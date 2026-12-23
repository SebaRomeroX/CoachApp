import type { RoutineItem } from '../types';

export function describeRoutineItem(item: RoutineItem): string {
  if (item.mode === 'time') return `${item.minutes} min`;
  if (item.reps <= 0 || item.sets <= 0) return 'Set parameters';

  const base = `${item.reps} reps × ${item.sets} sets`;
  return item.weightKg ? `${base} · ${item.weightKg} kg` : base;
}
