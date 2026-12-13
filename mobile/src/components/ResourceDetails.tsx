import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { validateNote } from '../lib/note';

export type CatalogResource = {
  id: number | string;
  title: string;
  durationMinutes?: number;
};

type ResourceDetailsProps = {
  resource: CatalogResource;
  initialNote?: string;
  savedNote?: string;
  statusMessage?: string;
  isSaving?: boolean;
  isEditingDisabled?: boolean;
  onSave?: (cleanedNote: string) => Promise<unknown> | unknown;
  onSaveNote?: (cleanedNote: string) => Promise<unknown> | unknown;
  onBack?: () => void;
};

export function ResourceDetails({
  resource,
  initialNote = '',
  savedNote: externalSavedNote = '',
  statusMessage = '',
  isSaving: externalIsSaving = false,
  isEditingDisabled = false,
  onSave,
  onSaveNote,
  onBack,
}: ResourceDetailsProps) {
  const startingNote = externalSavedNote || initialNote;
  const [noteInput, setNoteInput] = useState<string>(startingNote);
  const [savedNote, setSavedNote] = useState<string>(startingNote);
  const [errorText, setErrorText] = useState<string>('');
  const [localStatus, setLocalStatus] = useState<string>(statusMessage);
  const [internalSaving, setInternalSaving] = useState<boolean>(false);

  useEffect(() => {
    const nextNote = externalSavedNote || initialNote;
    setNoteInput(nextNote);
    setSavedNote(nextNote);
    setErrorText('');
  }, [resource.id, initialNote, externalSavedNote]);

  useEffect(() => {
    setLocalStatus(statusMessage);
  }, [statusMessage]);

  const busy = externalIsSaving || internalSaving;
  const inputDisabled = isEditingDisabled || busy;

  const handleSave = async () => {
    if (isEditingDisabled) {
      return;
    }
    setErrorText('');
    try {
      const cleaned = validateNote(noteInput);
      setInternalSaving(true);
      const saveHandler = onSave ?? onSaveNote;
      if (saveHandler) {
        await saveHandler(cleaned);
      }
      setSavedNote(cleaned);
      setNoteInput(cleaned);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Некоректна примітка.';
      setErrorText(message);
    } finally {
      setInternalSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{resource.title}</Text>
      {typeof resource.durationMinutes === 'number' ? (
        <Text style={styles.meta}>
          ID: {resource.id} · Тривалість: {resource.durationMinutes} хв
        </Text>
      ) : (
        <Text style={styles.meta}>ID: {resource.id}</Text>
      )}

      <Text style={styles.label} nativeID="note-input-label">
        Власна примітка (1-120 символів)
      </Text>
      <TextInput
        accessibilityLabel="Власна примітка"
        accessibilityLabelledBy="note-input-label"
        style={styles.input}
        value={noteInput}
        onChangeText={setNoteInput}
        editable={!inputDisabled}
        multiline
        placeholder="Введіть примітку..."
      />

      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={handleSave}
        disabled={inputDisabled}
      >
        <Text style={styles.buttonText}>Зберегти примітку</Text>
      </Pressable>

      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
      {localStatus ? <Text style={styles.status}>{localStatus}</Text> : null}

      <View style={styles.savedBox}>
        <Text style={styles.savedLabel}>Прийнята примітка:</Text>
        <Text testID="saved-note" style={styles.savedText}>
          {savedNote}
        </Text>
      </View>

      {onBack ? (
        <Pressable accessibilityRole="button" style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Назад до каталогу</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default ResourceDetails;

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  meta: {
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#999999',
    borderRadius: 6,
    padding: 10,
    minHeight: 80,
  },
  button: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  error: {
    color: '#b91c1c',
    fontSize: 14,
  },
  status: {
    fontSize: 14,
    fontWeight: '500',
  },
  savedBox: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    padding: 10,
    gap: 4,
  },
  savedLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  savedText: {
    fontSize: 14,
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#cccccc',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 14,
  },
});