import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { Resource } from '../types';

export type FavoritePriority = 'Звичайний' | 'Високий';

type ResourceCardProps = {
  resource: Resource;
  isFavorite: boolean;
  onToggle: () => void;
  onOpen: () => void;
  showPriorityControls?: boolean;
  priority?: FavoritePriority;
  onChangePriority?: (next: FavoritePriority) => void;
};

export function ResourceCard({
  resource,
  isFavorite,
  onToggle,
  onOpen,
  showPriorityControls = false,
  priority = 'Звичайний',
  onChangePriority,
}: ResourceCardProps) {
  const rec = resource as unknown as Record<string, unknown>;
  const metaParts: string[] = [];

  if (typeof rec.topic === 'string' && rec.topic.trim()) {
    metaParts.push(rec.topic.trim());
  } else if (typeof rec.level === 'string' && rec.level.trim()) {
    metaParts.push(rec.level.trim());
  }

  if (typeof rec.duration === 'number') {
    metaParts.push(`${rec.duration} хв`);
  } else if (typeof rec.minutes === 'number') {
    metaParts.push(`${rec.minutes} хв`);
  }

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Відкрити ресурс ${resource.title}`}
        style={styles.mainArea}
      >
        <Text style={styles.title}>{resource.title}</Text>
        {metaParts.length > 0 && (
          <Text style={styles.meta}>{metaParts.join(' • ')}</Text>
        )}
      </Pressable>

      {showPriorityControls && isFavorite && (
        <View style={styles.priorityBox}>
          <Text style={styles.priorityLabel}>
            Пріоритет: <Text style={styles.priorityValue}>{priority}</Text>
          </Text>

          <View style={styles.priorityButtons}>
            {(['Звичайний', 'Високий'] as const).map(option => {
              const selected = priority === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => onChangePriority?.(option)}
                  accessibilityRole="button"
                  accessibilityLabel={`Пріоритет ${option} для ${resource.title}`}
                  style={[
                    styles.priorityBtn,
                    selected && styles.priorityBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.priorityBtnText,
                      selected && styles.priorityBtnTextActive,
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        style={[styles.favButton, isFavorite && styles.favButtonActive]}
      >
        <Text style={[styles.favText, isFavorite && styles.favTextActive]}>
          {isFavorite ? 'В обраному' : 'Додати в обране'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 14,
    gap: 10,
  },
  mainArea: {
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  meta: {
    fontSize: 14,
    color: '#475569',
  },
  priorityBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    gap: 8,
  },
  priorityLabel: {
    fontSize: 14,
    color: '#1E293B',
  },
  priorityValue: {
    fontWeight: '700',
    color: '#0F172A',
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  priorityBtnActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  priorityBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  priorityBtnTextActive: {
    color: '#FFFFFF',
  },
  favButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  favButtonActive: {
    backgroundColor: '#0F172A',
  },
  favText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  favTextActive: {
    color: '#FFFFFF',
  },
});