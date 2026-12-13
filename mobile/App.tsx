import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  ResourceCard,
  type FavoritePriority,
} from './src/components/ResourceCard';
import ResourceDetails from './src/components/ResourceDetails';
import config from './src/api-config.json';
import { loadCatalog } from './src/lib/api';
import {
  readFavoritePriorities,
  resetFavoritePriorities,
  sortFavoritesByPriority,
  writeFavoritePriorities,
  type PrioritiesMap,
} from './src/lib/priorities';
import {
  createEmptySavedData,
  readSavedData,
  resetSavedData,
  writeSavedData,
  type SavedData,
} from './src/lib/storage';
import type { Resource } from './src/types';

type ActiveTab = 'catalog' | 'favorites';

function buildPlaceholderResource(id: number): Resource {
  return {
    id,
    title: `Збережений ресурс #${id}`,
  } as Resource;
}

export default function App() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');

  const [savedData, setSavedData] = useState<SavedData>(() =>
    createEmptySavedData()
  );
  const [favoritePriorities, setFavoritePriorities] = useState<PrioritiesMap>(
    {}
  );
  const [isRestoring, setIsRestoring] = useState(true);
  const [restoreError, setRestoreError] = useState('');
  const [isSavingLocal, setIsSavingLocal] = useState(false);
  const [storageNotice, setStorageNotice] = useState('');

  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const restoreFromStorage = useCallback(async () => {
    setIsRestoring(true);
    setRestoreError('');
    try {
      const [data, storedPriorities] = await Promise.all([
        readSavedData(),
        readFavoritePriorities(),
      ]);
      setSavedData(data);

      const cleanedPriorities: PrioritiesMap = {};
      for (const rawKey of Object.keys(data.favorites)) {
        const id = Number(rawKey);
        if (!Number.isNaN(id) && data.favorites[id]) {
          cleanedPriorities[id] = storedPriorities[id] ?? 'Звичайний';
        }
      }
      setFavoritePriorities(cleanedPriorities);
    } catch (cause) {
      const msg =
        cause instanceof Error
          ? cause.message
          : 'Не вдалося прочитати локальні дані.';
      setRestoreError(msg);
    } finally {
      setIsRestoring(false);
    }
  }, []);

  useEffect(() => {
    void restoreFromStorage();
  }, [restoreFromStorage]);

  const commitSavedData = useCallback(
    async (updater: (prev: SavedData) => SavedData): Promise<boolean> => {
      if (isRestoring || isSavingLocal) {
        return false;
      }
      setIsSavingLocal(true);
      setStorageNotice('');
      try {
        const next = updater(savedData);
        await writeSavedData(next);
        setSavedData(next);
        setStorageNotice('Збережено на пристрої.');
        return true;
      } catch (cause) {
        const msg =
          cause instanceof Error
            ? cause.message
            : 'Помилка запису в локальне сховище.';
        setStorageNotice(`Помилка локального збереження: ${msg}`);
        return false;
      } finally {
        setIsSavingLocal(false);
      }
    },
    [savedData, isRestoring, isSavingLocal]
  );

  async function toggleFavorite(id: number) {
    const wasFavorite = Boolean(savedData.favorites[id]);
    const ok = await commitSavedData(prev => {
      const nextFavorites: Record<number, true> = { ...prev.favorites };
      if (nextFavorites[id]) {
        delete nextFavorites[id];
      } else {
        nextFavorites[id] = true;
      }
      return {
        version: 1,
        favorites: nextFavorites,
        notes: { ...prev.notes },
      };
    });

    if (ok) {
      const nextPriorities: PrioritiesMap = { ...favoritePriorities };
      if (wasFavorite) {
        delete nextPriorities[id];
      } else {
        nextPriorities[id] = nextPriorities[id] ?? 'Звичайний';
      }
      setFavoritePriorities(nextPriorities);
      await writeFavoritePriorities(nextPriorities);
    }
  }

  async function handleChangePriority(
    id: number,
    nextPriority: FavoritePriority
  ) {
    const nextPriorities: PrioritiesMap = {
      ...favoritePriorities,
      [id]: nextPriority,
    };
    setFavoritePriorities(nextPriorities);
    try {
      await writeFavoritePriorities(nextPriorities);
      setStorageNotice('Збережено на пристрої.');
    } catch (cause) {
      const msg =
        cause instanceof Error
          ? cause.message
          : 'Помилка збереження пріоритету.';
      setStorageNotice(`Помилка локального збереження: ${msg}`);
    }
  }

  async function saveNote(id: number, text: string): Promise<boolean> {
    const cleaned = text.trim();
    return commitSavedData(prev => {
      const nextNotes: Record<number, string> = { ...prev.notes };
      if (cleaned.length === 0) {
        delete nextNotes[id];
      } else {
        nextNotes[id] = cleaned;
      }
      return {
        version: 1,
        favorites: { ...prev.favorites },
        notes: nextNotes,
      };
    });
  }

  async function handleResetOwnKey() {
    if (isRestoring || isSavingLocal) {
      return;
    }
    setIsSavingLocal(true);
    setRestoreError('');
    setStorageNotice('');
    try {
      await Promise.all([resetSavedData(), resetFavoritePriorities()]);
      setSavedData(createEmptySavedData());
      setFavoritePriorities({});
      setStorageNotice('Локальні дані за ключем очищено.');
    } catch (cause) {
      const msg =
        cause instanceof Error ? cause.message : 'Не вдалося очистити дані.';
      setStorageNotice(`Помилка очищення: ${msg}`);
    } finally {
      setIsSavingLocal(false);
    }
  }

  async function refresh(url: string = config.success, timeoutMs = 8000) {
    if (isRestoring) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const next = await loadCatalog(url, studentCode, timeoutMs);
      setResources(next);
      setHasLoaded(true);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : 'Запит не вдався';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  const editingLocked = isRestoring || isSavingLocal || Boolean(restoreError);
  const term = query.trim().toLowerCase();

  const favoriteIds = useMemo(
    () =>
      Object.keys(savedData.favorites)
        .map(Number)
        .filter(id => !Number.isNaN(id) && Boolean(savedData.favorites[id])),
    [savedData.favorites]
  );

  const favoriteIdsSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const effectiveResources = useMemo<Resource[]>(() => {
    const existingIds = new Set(resources.map(r => r.id));
    const missingPlaceholders = favoriteIds
      .filter(id => !existingIds.has(id))
      .map(id => buildPlaceholderResource(id));
    return [...resources, ...missingPlaceholders];
  }, [resources, favoriteIds]);

  const sourceList = useMemo(() => {
    if (activeTab === 'favorites') {
      const onlyFavorites = effectiveResources.filter(resource =>
        favoriteIdsSet.has(resource.id)
      );
      return sortFavoritesByPriority(onlyFavorites, favoritePriorities);
    }
    return effectiveResources;
  }, [activeTab, effectiveResources, favoriteIdsSet, favoritePriorities]);

  const visible = sourceList.filter(resource =>
    resource.title.toLowerCase().includes(term)
  );

  const unavailableFavoriteIds = favoriteIds.filter(
    id => !resources.some(resource => resource.id === id)
  );

  const selected = effectiveResources.find(
    resource => resource.id === selectedId
  );

  if (selectedId !== null) {
    if (!selected) {
      return (
        <SafeAreaProvider>
          <SafeAreaView style={styles.screen}>
            <Text style={styles.notFoundText}>Ресурс не знайдено</Text>
            <Pressable
              onPress={() => setSelectedId(null)}
              style={styles.clearButton}
              accessibilityRole="button"
            >
              <Text style={styles.clearButtonText}>До каталогу</Text>
            </Pressable>
          </SafeAreaView>
        </SafeAreaProvider>
      );
    }

    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.screen}>
          <ResourceDetails
            key={selected.id}
            resource={selected}
            savedNote={savedData.notes[selected.id] ?? ''}
            isSaving={isSavingLocal}
            isEditingDisabled={Boolean(restoreError) || isRestoring}
            onSave={text => saveNote(selected.id, text)}
            onBack={() => setSelectedId(null)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const trimmedCode = studentCode.trim();
  const isRefreshDisabled = loading || isRestoring || trimmedCode.length === 0;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <View style={styles.headerRow}>
          <Image
            source={require('./assets/resource.png')}
            style={styles.headerImage}
            resizeMode="contain"
            accessibilityLabel="Навчальний ресурс"
          />
          <Text style={styles.heading}>Мій каталог навчання</Text>
        </View>

        <View style={styles.navRow}>
          <Pressable
            onPress={() => setActiveTab('catalog')}
            accessibilityRole="button"
            style={[
              styles.tabButton,
              activeTab === 'catalog' && styles.activeTabButton,
            ]}
          >
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'catalog' && styles.activeTabButtonText,
              ]}
            >
              Каталог ({effectiveResources.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('favorites')}
            accessibilityRole="button"
            style={[
              styles.tabButton,
              activeTab === 'favorites' && styles.activeTabButton,
            ]}
          >
            <Text
              style={[
                styles.tabButtonText,
                activeTab === 'favorites' && styles.activeTabButtonText,
              ]}
            >
              Обране ({favoriteIds.length})
            </Text>
          </Pressable>
        </View>

        {isRestoring && (
          <Text style={styles.statusText} accessibilityLiveRegion="polite">
            Відновлюємо дані
          </Text>
        )}

        {restoreError !== '' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText} accessibilityLiveRegion="polite">
              Помилка відновлення локальних даних: {restoreError} Запис не перезаписано автоматично.
            </Text>
            <View style={styles.diagRow}>
              <Pressable
                onPress={() => void restoreFromStorage()}
                accessibilityRole="button"
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Повторити читання</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleResetOwnKey()}
                accessibilityRole="button"
                style={styles.clearButton}
              >
                <Text style={styles.clearButtonText}>Очистити локальний запис</Text>
              </Pressable>
            </View>
          </View>
        )}

        {storageNotice !== '' && !restoreError && (
          <Text style={styles.statusText} accessibilityLiveRegion="polite">
            {storageNotice}
          </Text>
        )}

        {activeTab === 'catalog' && (
          <View style={styles.apiPanel}>
            <Text style={styles.label}>Індивідуальний код студента</Text>
            <TextInput
              value={studentCode}
              onChangeText={setStudentCode}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Індивідуальний код студента"
              placeholder="Введіть код, виданий викладачем"
              style={styles.searchInput}
            />
            {trimmedCode.length === 0 && (
              <Text style={styles.hintText}>
                Щоб оновити каталог з АРІ, введіть індивідуальний код, який видає викладач. Поки код не введено, кнопка оновлення недоступна.
              </Text>
            )}

            <Pressable
              onPress={() => refresh()}
              disabled={isRefreshDisabled}
              accessibilityRole="button"
              style={[
                styles.refreshButton,
                isRefreshDisabled && styles.disabledButton,
              ]}
            >
              <Text style={styles.buttonText}>Оновити каталог</Text>
            </Pressable>

            {loading && (
              <Text style={styles.statusText} accessibilityLiveRegion="polite">
                Завантаження каталогу з АРІ...
              </Text>
            )}

            {!loading && !hasLoaded && (
              <Text style={styles.originText}>
                Джерело даних: локальні запасні дані (до першого успішного оновлення з АРІ).
              </Text>
            )}

            {!loading &&
              hasLoaded &&
              effectiveResources.length === 0 &&
              !error && (
                <Text style={styles.statusText}>
                  Сервер повернув порожній каталог (0 записів).
                </Text>
              )}

            {!loading && error !== '' && (
              <Text style={styles.errorText} accessibilityLiveRegion="polite">
                Помилка запиту: {error}. Збережено попередні дані (
                {hasLoaded ? 'останній успішний запит' : 'локальний запасний масив'}, записів: {effectiveResources.length}).
              </Text>
            )}
          </View>
        )}

        {activeTab === 'favorites' && unavailableFavoriteIds.length > 0 && (
          <View style={styles.noticeBox}>
            <Text style={styles.originText}>
              Ресурс зараз недоступний (збережені в обраному ID відсутні у поточному списку: {unavailableFavoriteIds.join(', ')}; локальні записи збережено).
            </Text>
          </View>
        )}

        <Text style={styles.label}>Пошук за назвою</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          accessibilityLabel="Пошук за назвою"
          placeholder="Введіть назву ресурсу..."
          style={styles.searchInput}
        />

        <View style={styles.controlsRow}>
          <Text style={styles.counter}>Знайдено: {visible.length}</Text>
          <Pressable
            onPress={() => setQuery('')}
            style={styles.clearButton}
            accessibilityRole="button"
          >
            <Text style={styles.clearButtonText}>Очистити пошук</Text>
          </Pressable>
        </View>

        <FlatList
          data={visible}
          keyExtractor={item => String(item.id)}
          extraData={{
            favorites: savedData.favorites,
            priorities: favoritePriorities,
          }}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              isFavorite={favoriteIdsSet.has(item.id)}
              showPriorityControls={activeTab === 'favorites'}
              priority={favoritePriorities[item.id] ?? 'Звичайний'}
              onChangePriority={next => void handleChangePriority(item.id, next)}
              onToggle={() => {
                if (!editingLocked) {
                  void toggleFavorite(item.id);
                }
              }}
              onOpen={() => setSelectedId(item.id)}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {activeTab === 'favorites'
                ? 'У списку обраного ще немає ресурсів. Відкрийте вкладку «Каталог» і натисніть «Додати в обране» на потрібній картці.'
                : effectiveResources.length === 0
                  ? 'У каталозі зараз немає завантажених ресурсів.'
                  : 'За вашим запитом збігів не знайдено. Натисніть «Очистити пошук», щоб повернути всі ресурси.'}
            </Text>
          }
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  headerImage: {
    width: 48,
    height: 48,
  },
  heading: {
    flex: 1,
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
  },
  navRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  activeTabButton: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  activeTabButtonText: {
    color: '#FFFFFF',
  },
  apiPanel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  noticeBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  hintText: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 10,
  },
  refreshButton: {
    backgroundColor: '#2563EB',
    padding: 12,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 15,
    color: '#1E293B',
    marginBottom: 8,
  },
  originText: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  errorText: {
    fontSize: 15,
    color: '#991B1B',
    marginBottom: 6,
  },
  diagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  counter: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  clearButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: 8,
  },
  clearButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  listContent: {
    gap: 12,
    paddingBottom: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#475569',
    marginTop: 12,
  },
  notFoundText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
});