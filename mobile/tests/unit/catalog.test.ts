import { parseResources } from '../../src/lib/catalog';

describe('parseResources', () => {
  test('відхиляє повторний id ресурсу (виявляє дублікати ідентифікаторів у списку)', () => {
    const duplicateInput = [
      { id: 10, title: 'Тема А', minutes: 15 },
      { id: 10, title: 'Тема Б', minutes: 20 },
    ];
    expect(() => parseResources(duplicateInput)).toThrow();
  });

  test('очищує крайні пробіли у назві ресурсу (виявляє втрату trim для title)', () => {
    const rawInput = [
      { id: 11, title: '  Практика TypeScript  ', minutes: 25 },
    ];
    expect(parseResources(rawInput)).toEqual([
      { id: 11, title: 'Практика TypeScript', minutes: 25 },
    ]);
  });
});