export function normalizeName(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeDni(value) {
  return value.trim().toUpperCase();
}
