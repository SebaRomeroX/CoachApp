import { useState, type FormEvent } from 'react';
import { hasRating, isUnseenFeedback } from '../lib/feedback';
import { describeRoutineItem } from '../lib/routine';
import type { Exercise, ExerciseFeedback, RoutineItem } from '../types';

interface Props {
  exercises: Exercise[];
  routine: RoutineItem[];
  feedback?: ExerciseFeedback[];
  onMarkFeedbackSeen: (exerciseId: string) => void;
  onAdd: (item: RoutineItem) => Promise<void>;
  onUpdate: (exerciseId: string, item: RoutineItem) => Promise<void>;
  onRemove: (exerciseId: string) => Promise<void>;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function RoutineSection({
  exercises,
  routine,
  feedback = [],
  onMarkFeedbackSeen,
  onAdd,
  onUpdate,
  onRemove,
}: Props) {
  const [exerciseId, setExerciseId] = useState('');
  const [mode, setMode] = useState<'time' | 'reps'>('reps');
  const [minutes, setMinutes] = useState('');
  const [reps, setReps] = useState('');
  const [sets, setSets] = useState('');
  const [weight, setWeight] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const assigned = routine
    .map((item) => ({
      item,
      exercise: exercises.find((exercise) => exercise.id === item.exerciseId),
    }))
    .filter((entry): entry is { item: RoutineItem; exercise: Exercise } => Boolean(entry.exercise));

  const available = exercises.filter(
    (exercise) => !routine.some((item) => item.exerciseId === exercise.id),
  );

  function resetForm() {
    setExerciseId('');
    setMode('reps');
    setMinutes('');
    setReps('');
    setSets('');
    setWeight('');
    setEditingId(null);
    setAdding(false);
    setError('');
  }

  function startEdit(item: RoutineItem) {
    const rating = feedback.find((entry) => entry.exerciseId === item.exerciseId);
    if (isUnseenFeedback(rating)) onMarkFeedbackSeen(item.exerciseId);

    setEditingId(item.exerciseId);
    setExerciseId(item.exerciseId);
    setMode(item.mode);
    setMinutes(item.mode === 'time' && item.minutes > 0 ? String(item.minutes) : '');
    setReps(item.mode === 'reps' && item.reps > 0 ? String(item.reps) : '');
    setSets(item.mode === 'reps' && item.sets > 0 ? String(item.sets) : '');
    setWeight(item.mode === 'reps' && item.weightKg ? String(item.weightKg) : '');
    setAdding(false);
    setError('');
  }

  function handleExerciseChange(nextId: string) {
    setExerciseId(nextId);

    if (!editingId) {
      const exercise = exercises.find((item) => item.id === nextId);
      if (exercise) setMode(exercise.metric);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exerciseId || pending) return;

    let item: RoutineItem;

    if (mode === 'time') {
      const parsedMinutes = Number(minutes);
      if (!parsedMinutes || parsedMinutes <= 0) return;
      item = { exerciseId, mode: 'time', minutes: parsedMinutes };
    } else {
      const parsedReps = Number(reps);
      const parsedSets = Number(sets);
      if (!parsedReps || !parsedSets || parsedReps <= 0 || parsedSets <= 0) return;

      const parsedWeight = Number(weight);
      item = {
        exerciseId,
        mode: 'reps',
        reps: parsedReps,
        sets: parsedSets,
        ...(weight && parsedWeight > 0 ? { weightKg: parsedWeight } : {}),
      };
    }

    setPending(true);
    setError('');

    try {
      if (editingId) await onUpdate(editingId, item);
      else await onAdd(item);
      resetForm();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the routine item');
    } finally {
      setPending(false);
    }
  }

  async function handleRemove(targetId: string) {
    setError('');
    if (editingId === targetId) resetForm();

    try {
      await onRemove(targetId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove the routine item');
    }
  }

  const paramFields =
    mode === 'time' ? (
      <label className="param">
        <input
          type="number"
          min="1"
          step="1"
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          placeholder="40"
          required
        />
        <span>min</span>
      </label>
    ) : (
      <>
        <label className="param">
          <input
            type="number"
            min="1"
            step="1"
            value={reps}
            onChange={(event) => setReps(event.target.value)}
            placeholder="15"
            required
          />
          <span>reps</span>
        </label>
        <label className="param">
          <input
            type="number"
            min="1"
            step="1"
            value={sets}
            onChange={(event) => setSets(event.target.value)}
            placeholder="3"
            required
          />
          <span>sets</span>
        </label>
        <label className="param">
          <input
            type="number"
            min="0"
            step="0.5"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder="—"
          />
          <span>kg</span>
        </label>
      </>
    );

  return (
    <section className="routine" aria-labelledby="routine-heading">
      <h3 id="routine-heading">Routine</h3>

      {assigned.length === 0 ? (
        <p className="routine-empty">No exercises assigned yet.</p>
      ) : (
        <ul className="routine-list">
          {assigned.map(({ item, exercise }) => {
            const isEditing = editingId === exercise.id;
            const rating = feedback.find((entry) => entry.exerciseId === exercise.id);
            const rated = hasRating(rating);
            const unseen = isUnseenFeedback(rating);

            return (
              <li key={exercise.id}>
                <div className="routine-row">
                  <div className="row-main">
                    <span className="row-title-row">
                      <span className="row-title">{exercise.name}</span>
                      {unseen && (
                        <span
                          className="notification-dot"
                          aria-label="New rating from trainee"
                          title="New rating from trainee"
                        />
                      )}
                    </span>
                    <span className="row-meta">{describeRoutineItem(item)}</span>
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      className="ghost small"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit ${exercise.name}`}
                    >
                      Edit
                    </button>
                  )}
                </div>

                {isEditing && (
                  <form className="routine-form routine-edit-form" onSubmit={handleSubmit}>
                    {rated && rating && (
                      <div className="rating-info" aria-label="Trainee rating">
                        <span className="rating-info-key">Trainee rating</span>
                        {(rating.like || rating.difficulty) && (
                          <p className="rating-info-line">
                            {[
                              rating.like && `Like: ${capitalize(rating.like)}`,
                              rating.difficulty &&
                                `Difficulty: ${capitalize(rating.difficulty)}`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                        {rating.note && (
                          <p className="rating-info-note">{`"${rating.note}"`}</p>
                        )}
                      </div>
                    )}

                    <div className="routine-params">{paramFields}</div>

                    {error && (
                      <p className="error" role="alert">
                        {error}
                      </p>
                    )}

                    <div className="routine-actions split">
                      <button
                        type="button"
                        className="ghost danger-text"
                        onClick={() => void handleRemove(exercise.id)}
                        disabled={pending}
                      >
                        Delete
                      </button>
                      <div className="routine-actions">
                        <button type="button" className="ghost" onClick={resetForm}>
                          Cancel
                        </button>
                        <button type="submit" disabled={pending}>
                          {pending ? 'Saving…' : 'Update'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editingId === null && (
        <>
          {exercises.length === 0 ? (
            <p className="routine-empty">Create an exercise first.</p>
          ) : !adding ? (
            available.length === 0 ? (
              <p className="routine-empty">All exercises are in the routine.</p>
            ) : (
              <button type="button" className="ghost small" onClick={() => setAdding(true)}>
                Add exercise
              </button>
            )
          ) : (
            <form className="routine-form" onSubmit={handleSubmit}>
              <select
                value={exerciseId}
                onChange={(event) => handleExerciseChange(event.target.value)}
                aria-label="Exercise"
                required
              >
                <option value="">Add exercise…</option>
                {available.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>
                    {exercise.name}
                  </option>
                ))}
              </select>

              <div className="routine-params">{paramFields}</div>

              <div className="routine-actions">
                <button type="submit" disabled={pending}>
                  {pending ? 'Saving…' : 'Add'}
                </button>
                <button type="button" className="ghost" onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
