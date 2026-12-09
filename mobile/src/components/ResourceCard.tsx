import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Resource } from '../types';

interface ResourceCardProps {
  resource: Resource;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({ resource }) => {
  const [isFavorite, setIsFavorite] = useState<boolean>(false);

  function handleToggle() {
    setIsFavorite(previous => !previous);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{resource.title}</Text>
      <Text style={styles.meta}>Тривалість: {resource.minutes} хв</Text>

      <Pressable
        onPress={handleToggle}
        style={styles.button}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>
          {isFavorite ? 'Прибрати з обраного' : 'Додати в обране'}
        </Text>
      </Pressable>

      <Text style={styles.status}>
        {isFavorite ? 'В обраному' : 'Не в обраному'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  meta: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#2563EB',
    padding: 12,
    borderRadius: 8,
    minHeight: 48,
    marginTop: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  status: {
    marginTop: 12,
    fontSize: 16,
    color: '#1E293B',
  },
});