import { useState, type FormEvent } from 'react';
import type { Exercise, RoutineItem } from '../types';

interface Props {
  exercises: Exercise[];
  routine: RoutineItem[];
  onAdd: (item: RoutineItem) => void;
  onUpdate: (exerciseId: string, item: RoutineItem) => void;
  onRemove: (exerciseId: string) => void;
}

function describe(item: RoutineItem): string {
  if (item.mode === 'time') return `${item.minutes} min`;
  if (item.reps <= 0 || item.sets <= 0) return 'Set parameters';

  const base = `${item.reps} reps × ${item.sets} sets`;
  return item.weightKg ? `${base} · ${item.weightKg} kg` : base;
}

export function RoutineSection({ exercises, routine, onAdd, onUpdate, onRemove }: Props) {
  const [exerciseId, setExerciseId] = useState('');
  const [mode, setMode] = useState<'time' | 'reps'>('reps');
  const [minutes, setMinutes] = useState('');
  const [reps, setReps] = useState('');
  const [sets, setSets] = useState('');
  const [weight, setWeight] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const assigned = routine
    .map((item) => ({
      item,
      exercise: exercises.find((exercise) => exercise.id === item.exerciseId),
    }))
    .filter((entry): entry is { item: RoutineItem; exercise: Exercise } => Boolean(entry.exercise));

  const available = exercises.filter(
    (exercise) => !routine.some((item) => item.exerciseId === exercise.id),
  );

  const selectable = editingId ? exercises : available;

  function resetForm() {
    setExerciseId('');
    setMode('reps');
    setMinutes('');
    setReps('');
    setSets('');
    setWeight('');
    setEditingId(null);
    setAdding(false);
  }

  function startEdit(item: RoutineItem) {
    setEditingId(item.exerciseId);
    setExerciseId(item.exerciseId);
    setMode(item.mode);
    setMinutes(item.mode === 'time' && item.minutes > 0 ? String(item.minutes) : '');
    setReps(item.mode === 'reps' && item.reps > 0 ? String(item.reps) : '');
    setSets(item.mode === 'reps' && item.sets > 0 ? String(item.sets) : '');
    setWeight(item.mode === 'reps' && item.weightKg ? String(item.weightKg) : '');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!exerciseId) return;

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

    if (editingId) onUpdate(editingId, item);
    else onAdd(item);

    resetForm();
  }

  return (
    <section className="routine" aria-labelledby="routine-heading">
      <h3 id="routine-heading">Routine</h3>

      {assigned.length === 0 ? (
        <p className="routine-empty">No exercises assigned yet.</p>
      ) : (
        <ul className="routine-list">
          {assigned.map(({ item, exercise }) => (
            <li key={exercise.id}>
              <div className="row-main">
                <span className="row-title">{exercise.name}</span>
                <span className="row-meta">{describe(item)}</span>
              </div>
              <button
                type="button"
                className="link"
                onClick={() => startEdit(item)}
                aria-label={`Edit ${exercise.name}`}
              >
                Edit
              </button>
              <button
                type="button"
                className="remove"
                onClick={() => {
                  if (editingId === exercise.id) resetForm();
                  onRemove(exercise.id);
                }}
                aria-label={`Remove ${exercise.name} from routine`}
                title="Remove"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {exercises.length === 0 ? (
        <p className="routine-empty">Create an exercise first.</p>
      ) : editingId === null && !adding ? (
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
            onChange={(event) => setExerciseId(event.target.value)}
            aria-label="Exercise"
            disabled={editingId !== null}
            required
          >
            <option value="">Add exercise…</option>
            {selectable.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>

          <div className="routine-params">
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as 'time' | 'reps')}
              aria-label="Parameter type"
            >
              <option value="reps">Reps</option>
              <option value="time">Time</option>
            </select>

            {mode === 'time' ? (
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
            )}
          </div>

          <div className="routine-actions">
            <button type="submit">{editingId ? 'Update' : 'Add'}</button>
            <button type="button" className="ghost" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
