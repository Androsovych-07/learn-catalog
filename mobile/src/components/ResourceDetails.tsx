import React, { useState } from 'react';
import {
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { validateNote } from '../lib/note';
import type { Resource } from '../types';

type ResourceDetailsProps = {
  resource: Resource;
  savedNote: string;
  isSaving: boolean;
  isEditingDisabled: boolean;
  onSave: (text: string) => Promise<boolean>;
  onBack: () => void;
};

export default function ResourceDetails(props: ResourceDetailsProps) {
  const [draft, setDraft] = useState(props.savedNote);
  const [message, setMessage] = useState('');

  const controlsDisabled = props.isSaving || props.isEditingDisabled;

  async function handleSave() {
    if (controlsDisabled) {
      return;
    }

    let cleaned: string;
    try {
      cleaned = validateNote(draft);
    } catch (cause) {
      const errMsg =
        cause instanceof Error ? cause.message : 'Некоректний текст примітки.';
      setMessage(errMsg);
      return;
    }

    const ok = await props.onSave(cleaned);
    if (!ok) {
      setMessage(
        'Не вдалося зберегти на пристрої. Перевірте чернетку та спробуйте ще раз.'
      );
      return;
    }

    setDraft(cleaned);
    setMessage('Збережено на пристрої.');
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable
        onPress={props.onBack}
        disabled={props.isSaving}
        style={[styles.backButton, props.isSaving && styles.disabledControl]}
        accessibilityRole="button"
      >
        <Text style={styles.backButtonText}>До каталогу</Text>
      </Pressable>

      <Text style={styles.title}>{props.resource.title}</Text>
      <Text style={styles.meta}>
        ID: {props.resource.id} · Тривалість: {props.resource.minutes} хв
      </Text>

      <Text style={styles.label}>Власна примітка (1-120 символів)</Text>
      <TextInput
        value={draft}
        onChangeText={text => {
          setDraft(text);
          setMessage('');
        }}
        editable={!controlsDisabled}
        multiline
        accessibilityLabel="Власна примітка"
        placeholder="Запишіть коротку примітку для цього ресурсу..."
        style={[styles.noteInput, controlsDisabled && styles.disabledInput]}
      />

      <Pressable
        onPress={handleSave}
        disabled={controlsDisabled}
        style={[styles.saveButton, controlsDisabled && styles.disabledControl]}
        accessibilityRole="button"
      >
        <Text style={styles.saveButtonText}>
          {props.isSaving ? 'Збереження...' : 'Зберегти примітку'}
        </Text>
      </Pressable>

      {message !== '' && (
        <Text style={styles.messageText} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}

      <View style={styles.savedBox}>
        <Text style={styles.savedLabel}>Прийнята примітка:</Text>
        <Text style={styles.savedValue}>
          {props.savedNote ? props.savedNote : 'Ще немає примітки'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 8,
    marginBottom: 16,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  meta: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    padding: 12,
    minHeight: 110,
    fontSize: 16,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  disabledInput: {
    backgroundColor: '#F1F5F9',
  },
  saveButton: {
    backgroundColor: '#2563EB',
    padding: 12,
    borderRadius: 8,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  disabledControl: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  messageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 14,
  },
  savedBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
  },
  savedLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  savedValue: {
    fontSize: 16,
    color: '#0F172A',
  },
});