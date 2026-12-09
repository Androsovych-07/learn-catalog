import React, { useState } from 'react';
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
import { ResourceCard } from './src/components/ResourceCard';
import ResourceDetails from './src/components/ResourceDetails';
import { resources as initialResources } from './src/data/resources';
import config from './src/api-config.json';
import { loadCatalog } from './src/lib/api';
import type { Resource } from './src/types';

export default function App() {
  const [resources, setResources] = useState<Resource[]>(initialResources);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [studentCode, setStudentCode] = useState('');
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});

  function toggleFavorite(id: number) {
    setFavorites(previous => ({
      ...previous,
      [id]: !previous[id],
    }));
  }

  function saveNote(id: number, text: string) {
    setNotes(previous => ({
      ...previous,
      [id]: text,
    }));
  }

  async function refresh(url: string = config.success, timeoutMs = 8000) {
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

  const term = query.trim().toLowerCase();
  const visible = resources.filter(resource =>
    resource.title.toLowerCase().includes(term)
  );

  const selected = resources.find(resource => resource.id === selectedId);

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
            savedNote={notes[selected.id] ?? ''}
            onSave={text => saveNote(selected.id, text)}
            onBack={() => setSelectedId(null)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const trimmedCode = studentCode.trim();
  const isRefreshDisabled = loading || trimmedCode.length === 0;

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

          {!loading && hasLoaded && resources.length === 0 && !error && (
            <Text style={styles.statusText}>
              Сервер повернув порожній каталог (0 записів).
            </Text>
          )}

          {!loading && error !== '' && (
            <Text style={styles.errorText} accessibilityLiveRegion="polite">
              Помилка запиту: {error}. Збережено попередні дані ({hasLoaded ? 'останній успішний запит' : 'локальний запасний масив'}, записів: {resources.length}).
            </Text>
          )}

          <Pressable
            onPress={() => setShowDiagnostics(prev => !prev)}
            accessibilityRole="button"
            style={styles.diagToggle}
          >
            <Text style={styles.diagToggleText}>
              {showDiagnostics ? 'Сховати діагностику сценаріїв' : 'Показати діагностику сценаріїв'}
            </Text>
          </Pressable>

          {showDiagnostics && (
            <View style={styles.diagRow}>
              <Pressable
                onPress={() => refresh(config.empty)}
                disabled={loading || trimmedCode.length === 0}
                accessibilityRole="button"
                style={styles.diagButton}
              >
                <Text style={styles.diagButtonText}>/empty</Text>
              </Pressable>
              <Pressable
                onPress={() => refresh(config.invalid)}
                disabled={loading || trimmedCode.length === 0}
                accessibilityRole="button"
                style={styles.diagButton}
              >
                <Text style={styles.diagButtonText}>/invalid</Text>
              </Pressable>
              <Pressable
                onPress={() => refresh(config.error)}
                disabled={loading || trimmedCode.length === 0}
                accessibilityRole="button"
                style={styles.diagButton}
              >
                <Text style={styles.diagButtonText}>/error</Text>
              </Pressable>
              <Pressable
                onPress={() => refresh(config.slow, 500)}
                disabled={loading || trimmedCode.length === 0}
                accessibilityRole="button"
                style={styles.diagButton}
              >
                <Text style={styles.diagButtonText}>/slow (500мс)</Text>
              </Pressable>
            </View>
          )}
        </View>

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
          extraData={favorites}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              isFavorite={Boolean(favorites[item.id])}
              onToggle={() => toggleFavorite(item.id)}
              onOpen={() => setSelectedId(item.id)}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {resources.length === 0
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
    marginBottom: 16,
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
  apiPanel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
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
    marginTop: 4,
  },
  originText: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  errorText: {
    fontSize: 15,
    color: '#991B1B',
    marginTop: 4,
  },
  diagToggle: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  diagToggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    textDecorationLine: 'underline',
  },
  diagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  diagButton: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  diagButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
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