/**
 * localStorage persistence, kept behind a versioned envelope so the shape can
 * migrate later without dropping the user's data.
 */

export interface Envelope<T> {
  v: number;
  items: T[];
}

const VERSION = 1;

export const KEYS = {
  trainees: 'coachapp.trainees',
  exercises: 'coachapp.exercises',
} as const;

export function load<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('items' in parsed) ||
      !Array.isArray((parsed as Envelope<T>).items)
    ) {
      return [];
    }

    return (parsed as Envelope<T>).items;
  } catch {
    // Corrupt or unreadable storage should never break the app.
    return [];
  }
}

export function save<T>(key: string, items: T[]): void {
  try {
    const envelope: Envelope<T> = { v: VERSION, items };
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Quota exceeded or storage disabled; the session keeps working in memory.
  }
}
