import { validateNote } from '../../src/lib/note';

describe('validateNote', () => {
  test('одна літера після trim', () => {
    expect(validateNote(' a ')).toBe('a');
  });

  test('порожній рядок відхиляється', () => {
    expect(() => validateNote('')).toThrow();
  });

  test('рядок лише з пробілів відхиляється', () => {
    expect(() => validateNote('     ')).toThrow();
  });

  test('примітка рівно з 120 символів приймається після trim', () => {
    const exact120 = 'а'.repeat(120);
    expect(validateNote(`  ${exact120}  `)).toBe(exact120);
  });

  test('примітка з 121 символу відхиляється', () => {
    const over121 = 'а'.repeat(121);
    expect(() => validateNote(over121)).toThrow();
  });
});