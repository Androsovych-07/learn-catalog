import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  PRIORITIES_STORAGE_KEY,
  parsePriorities,
  readFavoritePriorities,
  sortFavoritesByPriority,
  writeFavoritePriorities,
} from '../../src/lib/priorities';
import type { Resource } from '../../src/types';

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => store[key] ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        store[key] = value;
      }),
      removeItem: jest.fn(async (key: string) => {
        delete store[key];
      }),
      clear: jest.fn(async () => {
        store = {};
      }),
    },
  };
});

describe('пріоритет в обраному (варіант В03)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('показує ресурси з високим пріоритетом першими у списку обраного', () => {
    const items = [
      { id: 1, title: 'Ресурс А' },
      { id: 2, title: 'Ресурс В' },
      { id: 3, title: 'Ресурс С' },
    ] as Resource[];

    const sorted = sortFavoritesByPriority(items, {
      1: 'Звичайний',
      2: 'Високий',
      3: 'Звичайний',
    });

    expect(sorted.map(item => item.id)).toEqual([2, 1, 3]);
  });

  test('зберігає та відновлює пріоритети за ідентифікатором ресурсу', async () => {
    await writeFavoritePriorities({
      1: 'Звичайний',
      2: 'Високий',
    });

    const raw = await AsyncStorage.getItem(PRIORITIES_STORAGE_KEY);
    expect(raw).not.toBeNull();

    const restored = await readFavoritePriorities();
    expect(restored).toEqual({
      1: 'Звичайний',
      2: 'Високий',
    });
  });

  test('відфільтровує некоректні значення під час читання пріоритетів', () => {
    const parsed = parsePriorities({
      '1': 'Високий',
      '2': 'Невідомий',
      '-5': 'Високий',
      abc: 'Звичайний',
    });

    expect(parsed).toEqual({
      1: 'Високий',
    });
  });
});