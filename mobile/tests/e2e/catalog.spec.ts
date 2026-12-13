import { test, expect, type Page } from '@playwright/test';

const APP_URL = 'http://127.0.0.1:8098';
const API_BASE_URL =
  process.env.CATALOG_API_URL ?? 'https://learn-catalog-api.earlold.deno.net';
const RESOURCE_A = process.env.E2E_RESOURCE_A ?? 'Ресурс А';
const RESOURCE_B = process.env.E2E_RESOURCE_B ?? 'Ресурс В';

function requireAccessCode(): string {
  const code = process.env.CATALOG_ACCESS_CODE;
  if (!code) {
    console.error('Налаштуйте CATALOG_ACCESS_CODE');
    throw new Error('Налаштуйте CATALOG_ACCESS_CODE');
  }
  return code;
}

function isCatalogApiEndpoint(requestUrl: string): boolean {
  try {
    const parsed = new URL(requestUrl);
    const apiParsed = new URL(API_BASE_URL);
    return (
      parsed.origin === apiParsed.origin &&
      (parsed.pathname.endsWith('/success') || parsed.pathname.endsWith('/me/state'))
    );
  } catch {
    return false;
  }
}

async function signInAndLoadCatalog(
  page: Page,
  accessCode: string,
  expectGet200: boolean
): Promise<void> {
  const codeField = page.getByLabel('Індивідуальний код студента');
  await codeField.fill(accessCode);

  const updateBtn = page.getByRole('button', { name: /оновити каталог/i });

  if (expectGet200) {
    const failedRequests: string[] = [];
    const onRequestFailed = (req: {
      url(): string;
      method(): string;
      failure(): { errorText?: string } | null;
    }) => {
      if (isCatalogApiEndpoint(req.url())) {
        failedRequests.push(
          `${req.method()} ${req.url()} -> ${req.failure()?.errorText ?? 'failed'}`
        );
      }
    };
    page.on('requestfailed', onRequestFailed);

    try {
      const getResPromise = page.waitForResponse(
        (resp) => isCatalogApiEndpoint(resp.url()) && resp.request().method() === 'GET',
        { timeout: 25000 }
      );
      await updateBtn.click();
      const getRes = await getResPromise;
      expect(
        getRes.status(),
        `Очікувався статус 200 на GET ${getRes.url()}, але отримано ${getRes.status()}`
      ).toBe(200);
    } catch (err) {
      if (failedRequests.length > 0) {
        throw new Error(
          `Запит до API не дійшов або завершився помилкою мережі: ${failedRequests.join('; ')}. Першопричина: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }
      throw err;
    } finally {
      page.off('requestfailed', onRequestFailed);
    }
  } else {
    await updateBtn.click();
  }
}

async function openResourceCard(page: Page, title: string): Promise<void> {
  const searchField = page.getByLabel(/пошук/i);
  if ((await searchField.count()) > 0) {
    await searchField.fill(title);
  }
  await page.getByRole('button', { name: new RegExp(title, 'i') }).click();
}

test('позитивний сценарій: запис примітки для ресурсу А та перевірка після повторного входу', async ({
  page,
  browser,
}) => {
  const accessCode = requireAccessCode();
  const initialNote = `Початкова примітка А ${Date.now()}`;
  const updatedNote = `Оновлена примітка А ${Date.now()}`;

  await page.goto('/');
  await signInAndLoadCatalog(page, accessCode, true);
  await openResourceCard(page, RESOURCE_A);

  const noteField = page.getByLabel(/власна примітка|примітк/i);
  const saveBtn = page.getByRole('button', { name: /зберегти примітку/i });
  const savedNote = page.getByTestId('saved-note');

  const currentNote = (await savedNote.count()) > 0 ? await savedNote.innerText() : '';
  if (currentNote !== initialNote) {
    await noteField.fill(initialNote);
    await saveBtn.click();
    await expect(page.getByText(/збережено/i)).toBeVisible();
  }

  await noteField.fill(updatedNote);
  await saveBtn.click();
  await expect(page.getByText(/збережено/i)).toBeVisible();
  await expect(page.getByTestId('saved-note')).toHaveText(updatedNote);

  await page.reload();
  await signInAndLoadCatalog(page, accessCode, false);
  await openResourceCard(page, RESOURCE_A);
  await expect(page.getByTestId('saved-note')).toHaveText(updatedNote);

  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(APP_URL);

    const freshGetPromise = freshPage.waitForResponse(
      (resp) =>
        isCatalogApiEndpoint(resp.url()) &&
        resp.request().method() === 'GET' &&
        resp.status() === 200
    );
    await freshPage.getByLabel('Індивідуальний код студента').fill(accessCode);
    await freshPage.getByRole('button', { name: /оновити каталог/i }).click();
    const freshGetResponse = await freshGetPromise;
    expect(freshGetResponse.status()).toBe(200);

    await openResourceCard(freshPage, RESOURCE_A);
    await expect(freshPage.getByTestId('saved-note')).toHaveText(updatedNote);
  } finally {
    await freshContext.close();
  }
});

test('негативний сценарій: некоректне введення для ресурсу В лишає попередній запис', async ({
  page,
  browser,
}) => {
  const accessCode = requireAccessCode();
  const previousNote = `Попередній запис В ${Date.now()}`;
  const invalidLongNote = 'а'.repeat(121);

  await page.goto('/');
  await signInAndLoadCatalog(page, accessCode, true);
  await openResourceCard(page, RESOURCE_B);

  const noteField = page.getByLabel(/власна примітка|примітк/i);
  const saveBtn = page.getByRole('button', { name: /зберегти примітку/i });
  const savedNote = page.getByTestId('saved-note');

  const existingNote = (await savedNote.count()) > 0 ? await savedNote.innerText() : '';
  if (existingNote !== previousNote) {
    await noteField.fill(previousNote);
    await saveBtn.click();
    await expect(page.getByText(/збережено/i)).toBeVisible();
  }

  let putCountAfterReject = 0;
  page.on('request', (req) => {
    if (req.method() === 'PUT' && isCatalogApiEndpoint(req.url())) {
      putCountAfterReject += 1;
    }
  });

  await noteField.fill(invalidLongNote);
  await saveBtn.click();
  await expect(page.getByText(/120 символів/i)).toBeVisible();
  expect(putCountAfterReject).toBe(0);

  const freshContext = await browser.newContext();
  try {
    const freshPage = await freshContext.newPage();
    await freshPage.goto(APP_URL);

    const freshGetPromise = freshPage.waitForResponse(
      (resp) =>
        isCatalogApiEndpoint(resp.url()) &&
        resp.request().method() === 'GET' &&
        resp.status() === 200
    );
    await freshPage.getByLabel('Індивідуальний код студента').fill(accessCode);
    await freshPage.getByRole('button', { name: /оновити каталог/i }).click();
    await freshGetPromise;

    await openResourceCard(freshPage, RESOURCE_B);
    await expect(freshPage.getByTestId('saved-note')).toHaveText(previousNote);
    expect(putCountAfterReject).toBe(0);
  } finally {
    await freshContext.close();
  }
});