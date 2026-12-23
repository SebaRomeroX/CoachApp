export type Group = string;

export const METRICS = ['time', 'reps'] as const;

export type Metric = (typeof METRICS)[number];

export type RoutineItem =
  | { exerciseId: string; mode: 'time'; minutes: number; unseen?: boolean }
  | {
      exerciseId: string;
      mode: 'reps';
      reps: number;
      sets: number;
      weightKg?: number;
      unseen?: boolean;
    };

export type FeedbackLike = 'like' | 'dislike';
export type FeedbackDifficulty = 'easy' | 'fine' | 'hard';

export type ChatSender = 'coach' | 'trainee';

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  text: string;
  createdAt: string;
  seenAt?: string | null;
}

export interface ExerciseFeedback {
  exerciseId: string;
  like?: FeedbackLike | null;
  difficulty?: FeedbackDifficulty | null;
  note?: string | null;
  updatedAt?: string | null;
  seenAt?: string | null;
}

export interface FeedbackPatch {
  like?: FeedbackLike | null;
  difficulty?: FeedbackDifficulty | null;
  note?: string | null;
}

export interface Trainee {
  id: string;
  name: string;
  dni: string;
  email?: string | null;
  notes?: string | null;
  routine?: RoutineItem[];
  feedback?: ExerciseFeedback[];
  messages?: ChatMessage[];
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
