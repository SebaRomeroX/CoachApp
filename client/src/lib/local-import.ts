import type { Exercise, RoutineItem, Trainee } from '../types';
import { KEYS, load } from './storage';

interface LocalRoutineItem {
  exerciseId?: unknown;
  mode?: unknown;
  minutes?: unknown;
  reps?: unknown;
  sets?: unknown;
  weightKg?: unknown;
}

function sanitizeRoutine(value: unknown, exerciseIds: Set<string>): RoutineItem[] {
  if (!Array.isArray(value)) return [];

  const items: RoutineItem[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as LocalRoutineItem;
    if (typeof item.exerciseId !== 'string') continue;
    if (!exerciseIds.has(item.exerciseId) || seen.has(item.exerciseId)) continue;

    if (item.mode === 'time') {
      const minutes = item.minutes;
      if (typeof minutes === 'number' && Number.isInteger(minutes) && minutes >= 1 && minutes <= 600) {
        items.push({ exerciseId: item.exerciseId, mode: 'time', minutes });
        seen.add(item.exerciseId);
      }
    } else if (item.mode === 'reps') {
      const reps = item.reps;
      const sets = item.sets;
      const weight = item.weightKg;
      if (
        typeof reps === 'number' &&
        Number.isInteger(reps) &&
        reps >= 1 &&
        reps <= 100 &&
        typeof sets === 'number' &&
        Number.isInteger(sets) &&
        sets >= 1 &&
        sets <= 50
      ) {
        const validWeight = typeof weight === 'number' && weight >= 0 && weight <= 500;
        items.push({
          exerciseId: item.exerciseId,
          mode: 'reps',
          reps,
          sets,
          ...(validWeight ? { weightKg: weight } : {}),
        });
        seen.add(item.exerciseId);
      }
    }
  }

  return items;
}

/** Local data shaped for POST /api/import; invalid routine entries are dropped. */
export function readLocalImport(): { exercises: Exercise[]; trainees: Trainee[] } {
  const exercises = load<Exercise>(KEYS.exercises);
  const trainees = load<Trainee>(KEYS.trainees);
  const exerciseIds = new Set(exercises.map((exercise) => exercise.id));

  return {
    exercises,
    trainees: trainees.map((trainee) => ({
      ...trainee,
      routine: sanitizeRoutine(trainee.routine, exerciseIds),
    })),
  };
}

export function hasLocalData(payload: { exercises: Exercise[]; trainees: Trainee[] }): boolean {
  return payload.exercises.length > 0 || payload.trainees.length > 0;
}
