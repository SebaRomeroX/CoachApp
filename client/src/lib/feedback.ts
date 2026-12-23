import type { ExerciseFeedback, Trainee } from '../types';

export function hasRating(entry?: ExerciseFeedback | null): boolean {
  return Boolean(entry && (entry.like || entry.difficulty || entry.note));
}

export function hasUnseenFeedback(trainee: Trainee): boolean {
  const feedback = trainee.feedback ?? [];
  const seenAt = trainee.feedbackSeenAt ? Date.parse(trainee.feedbackSeenAt) : null;

  return feedback.some((entry) => {
    if (!hasRating(entry)) return false;
    if (seenAt === null) return true;
    if (!entry.updatedAt) return false;
    return Date.parse(entry.updatedAt) > seenAt;
  });
}
