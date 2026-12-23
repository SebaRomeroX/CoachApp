import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '../api';
import { ChatSection } from '../components/ChatSection';
import { ExerciseFeedbackForm } from '../components/ExerciseFeedbackForm';
import { describeRoutineItem } from '../lib/routine';
import type { Exercise, ExerciseFeedback, RoutineItem, Trainee } from '../types';

interface Props {
  name: string;
  onLogout: () => void;
}

export function TraineeHome({ name, onLogout }: Props) {
  const [trainee, setTrainee] = useState<Trainee | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ratingId, setRatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const profile = await api.myProfile();
      setTrainee(profile.trainee);
      setExercises(profile.exercises);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        onLogout();
        return;
      }
      setError(caught instanceof Error ? caught.message : 'Could not load your profile');
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // The cookie is cleared client-side by the auth gate regardless.
    }
    onLogout();
  }

  function handleFeedbackSaved(updated: ExerciseFeedback) {
    setTrainee((prev) => {
      if (!prev) return prev;
      const rest = (prev.feedback ?? []).filter(
        (entry) => entry.exerciseId !== updated.exerciseId,
      );
      return { ...prev, feedback: [...rest, updated] };
    });
  }

  function handleRateClick(exerciseId: string) {
    if (ratingId === exerciseId) {
      setRatingId(null);
      return;
    }

    setRatingId(exerciseId);

    const item = trainee?.routine?.find((entry) => entry.exerciseId === exerciseId);
    if (item?.unseen) {
      setTrainee((prev) =>
        prev
          ? {
              ...prev,
              routine: (prev.routine ?? []).map((entry) =>
                entry.exerciseId === exerciseId ? { ...entry, unseen: false } : entry,
              ),
            }
          : prev,
      );
      api.markRoutineSeen(exerciseId).catch(() => {});
    }
  }

  const assigned = (trainee?.routine ?? [])
    .map((item) => ({
      item,
      exercise: exercises.find((exercise) => exercise.id === item.exerciseId),
    }))
    .filter((entry): entry is { item: RoutineItem; exercise: Exercise } =>
      Boolean(entry.exercise),
    );

  return (
    <>
      <header className="app-head">
        <div>
          <h1>CoachApp</h1>
          <p>Signed in as {name}.</p>
        </div>
        <button type="button" className="ghost small" onClick={handleLogout}>
          Log out
        </button>
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <main className="trainee-home">
        {loading ? (
          <p className="empty">Loading…</p>
        ) : trainee ? (
          <section className="panel" aria-labelledby="trainee-card-heading">
            <h2 id="trainee-card-heading" className="profile-name">
              {trainee.name}
            </h2>

            <div className="details">
              <p className="detail-line">{trainee.dni}</p>
              {trainee.email && <p className="detail-line">{trainee.email}</p>}
              <p className="detail-line detail-added">
                <span className="detail-key">Added</span>{' '}
                {new Date(trainee.createdAt).toLocaleDateString()}
              </p>
            </div>

            <section className="routine" aria-labelledby="trainee-routine-heading">
              <h3 id="trainee-routine-heading">Routine</h3>

              {assigned.length === 0 ? (
                <p className="routine-empty">No exercises assigned yet.</p>
              ) : (
                <ul className="routine-list read-only">
                  {assigned.map(({ item, exercise }) => {
                    const ratingOpen = ratingId === exercise.id;
                    const current = trainee.feedback?.find(
                      (entry) => entry.exerciseId === exercise.id,
                    );

                    return (
                      <li key={exercise.id}>
                        <div className="routine-row">
                          <div className="row-main">
                            <span className="row-title-row">
                              <span className="row-title">{exercise.name}</span>
                              {item.unseen && (
                                <span
                                  className="notification-dot"
                                  aria-label="Routine updated"
                                  title="Routine updated"
                                />
                              )}
                            </span>
                            <span className="row-meta">{describeRoutineItem(item)}</span>
                          </div>
                          <button
                            type="button"
                            className="ghost small"
                            onClick={() => handleRateClick(exercise.id)}
                            aria-expanded={ratingOpen}
                            aria-label={`Rate ${exercise.name}`}
                          >
                            {ratingOpen ? 'Close' : 'Rate'}
                          </button>
                        </div>

                        {ratingOpen && (
                          <ExerciseFeedbackForm
                            exerciseId={exercise.id}
                            initial={current}
                            onSaved={handleFeedbackSaved}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <ChatSection
              role="trainee"
              initialMessages={trainee.messages ?? []}
            />
          </section>
        ) : null}
      </main>
    </>
  );
}
