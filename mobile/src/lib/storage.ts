import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEY = 'learn-catalog:local:v3';

export type SavedData = {
  version: 1;
  favorites: Record<number, true>;
  notes: Record<number, string>;
};

export function createEmptySavedData(): SavedData {
  return {
    version: 1,
    favorites: {},
    notes: {},
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePositiveIntKey(key: string): number | null {
  if (!/^[1-9]\d*$/.test(key)) {
    return null;
  }
  const num = Number(key);
  if (!Number.isSafeInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

export function parseSaved(value: unknown): SavedData {
  if (!isPlainObject(value)) {
    throw new Error('Очікувався об’єкт збережених даних.');
  }

  if (value.version !== 1) {
    throw new Error('Непідтримувана версія збережених даних.');
  }

  if (!isPlainObject(value.favorites)) {
    throw new Error('Некоректний словник обраного.');
  }

  if (!isPlainObject(value.notes)) {
    throw new Error('Некоректний словник приміток.');
  }

  const favorites: Record<number, true> = {};
  for (const [rawKey, rawVal] of Object.entries(value.favorites)) {
    const id = parsePositiveIntKey(rawKey);
    if (id === null) {
      throw new Error(`Некоректний ключ обраного: "${rawKey}".`);
    }
    if (rawVal !== true) {
      throw new Error(`Некоректне значення обраного для id ${id}.`);
    }
    favorites[id] = true;
  }

  const notes: Record<number, string> = {};
  for (const [rawKey, rawVal] of Object.entries(value.notes)) {
    const id = parsePositiveIntKey(rawKey);
    if (id === null) {
      throw new Error(`Некоректний ключ примітки: "${rawKey}".`);
    }
    if (typeof rawVal !== 'string') {
      throw new Error(`Примітка для id ${id} має бути рядком.`);
    }
    const cleaned = rawVal.trim();
    if (cleaned.length < 1 || cleaned.length > 120) {
      throw new Error(`Некоректна довжина примітки для id ${id}.`);
    }
    notes[id] = cleaned;
  }

  return {
    version: 1,
    favorites,
    notes,
  };
}

export async function readSavedData(): Promise<SavedData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return createEmptySavedData();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Пошкоджений JSON у локальному сховищі.');
  }

  return parseSaved(parsed);
}

export async function writeSavedData(next: SavedData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export async function resetSavedData(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}