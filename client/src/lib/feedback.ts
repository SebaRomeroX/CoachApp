import type { ExerciseFeedback, Trainee } from '../types';

export function hasRating(entry?: ExerciseFeedback | null): boolean {
  return Boolean(entry && (entry.like || entry.difficulty || entry.note));
}

export function isUnseenFeedback(entry?: ExerciseFeedback | null): boolean {
  return hasRating(entry) && !entry?.seenAt;
}

export function hasUnseenFeedback(trainee: Trainee): boolean {
  return (trainee.feedback ?? []).some((entry) => isUnseenFeedback(entry));
}
