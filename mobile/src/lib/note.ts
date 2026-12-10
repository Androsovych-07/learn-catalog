export function validateNote(text: string): string {
  const cleaned = text.trim();

  if (cleaned.length === 0) {
    throw new Error('Примітка не може бути порожньою.');
  }

  if (cleaned.length >= 120) {
    throw new Error('Примітка не може перевищувати 120 символів.');
  }

  return cleaned;
}