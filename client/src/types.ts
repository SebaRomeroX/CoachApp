export const GROUPS = ['push', 'pull', 'legs', 'core', 'full body'] as const;

export type Group = (typeof GROUPS)[number];

export const METRICS = ['time', 'reps'] as const;

export type Metric = (typeof METRICS)[number];

export type RoutineItem =
  | { exerciseId: string; mode: 'time'; minutes: number }
  | { exerciseId: string; mode: 'reps'; reps: number; sets: number; weightKg?: number };

export interface Trainee {
  id: string;
  name: string;
  dni: string;
  email?: string | null;
  notes?: string | null;
  routine?: RoutineItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface Exercise {
  id: string;
  name: string;
  group?: Group | null;
  description?: string | null;
  metric: Metric;
  createdAt: string;
  updatedAt?: string;
}

/** Fields a create form provides; the server assigns ids and timestamps. */
export interface TraineeDraft {
  name: string;
  dni: string;
  email?: string;
  notes?: string;
}

export interface ExerciseDraft {
  name: string;
  group?: Group;
  description?: string;
  metric: Metric;
}

/** Partial update; null clears an optional field. */
export interface TraineePatch {
  name?: string;
  dni?: string;
  email?: string | null;
  notes?: string | null;
}

export interface ExercisePatch {
  name?: string;
  group?: Group | null;
  description?: string | null;
  metric?: Metric;
}
