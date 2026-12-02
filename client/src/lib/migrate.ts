import type { RoutineItem, Trainee } from '../types';

/**
 * Routines used to be plain exercise IDs. Map them to reps items with no numbers
 * so the coach can fill the parameters in with the routine's Edit action.
 */
function normalizeRoutine(value: unknown): RoutineItem[] {
  if (!Array.isArray(value)) return [];

  const items: RoutineItem[] = [];

  for (const entry of value) {
    if (typeof entry === 'string') {
      items.push({ exerciseId: entry, mode: 'reps', reps: 0, sets: 0 });
      continue;
    }

    if (entry && typeof entry === 'object' && typeof (entry as { exerciseId?: unknown }).exerciseId === 'string') {
      items.push(entry as RoutineItem);
    }
  }

  return items;
}

export function migrateTrainee(value: unknown): Trainee {
  const trainee = value as Trainee;
  return { ...trainee, routine: normalizeRoutine(trainee.routine) };
}
