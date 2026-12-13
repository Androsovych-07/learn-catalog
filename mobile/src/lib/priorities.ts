import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FavoritePriority } from '../components/ResourceCard';
import type { Resource } from '../types';

export const PRIORITIES_STORAGE_KEY = 'learn-catalog:priorities:v1';

export type PrioritiesMap = Record<number, FavoritePriority>;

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

export function parsePriorities(value: unknown): PrioritiesMap {
  if (!isPlainObject(value)) {
    return {};
  }

  const result: PrioritiesMap = {};
  for (const [rawKey, rawVal] of Object.entries(value)) {
    const id = parsePositiveIntKey(rawKey);
    if (id === null) {
      continue;
    }
    if (rawVal === 'Високий' || rawVal === 'Звичайний') {
      result[id] = rawVal;
    }
  }
  return result;
}

export async function readFavoritePriorities(): Promise<PrioritiesMap> {
  const raw = await AsyncStorage.getItem(PRIORITIES_STORAGE_KEY);
  if (raw === null) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsePriorities(parsed);
  } catch {
    return {};
  }
}

export async function writeFavoritePriorities(
  priorities: PrioritiesMap
): Promise<void> {
  await AsyncStorage.setItem(
    PRIORITIES_STORAGE_KEY,
    JSON.stringify(priorities)
  );
}

export async function resetFavoritePriorities(): Promise<void> {
  await AsyncStorage.removeItem(PRIORITIES_STORAGE_KEY);
}

export function sortFavoritesByPriority(
  items: Resource[],
  priorities: PrioritiesMap
): Resource[] {
  return [...items].sort((a, b) => {
    const pa = priorities[a.id] === 'Високий' ? 1 : 0;
    const pb = priorities[b.id] === 'Високий' ? 1 : 0;
    return pb - pa;
  });
}