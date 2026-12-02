/**
 * Trim, collapse inner whitespace and lowercase — the canonical form used to
 * compare names for duplicates ("Push  Up" and "push up" are the same exercise).
 */
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}
