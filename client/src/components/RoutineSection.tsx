import { useState, type FormEvent } from 'react';
import type { Exercise } from '../types';

interface Props {
  exercises: Exercise[];
  routineIds: string[];
  onAdd: (exerciseId: string) => void;
  onRemove: (exerciseId: string) => void;
}

export function RoutineSection({ exercises, routineIds, onAdd, onRemove }: Props) {
  const [selected, setSelected] = useState('');

  const routine = routineIds
    .map((id) => exercises.find((exercise) => exercise.id === id))
    .filter((exercise): exercise is Exercise => Boolean(exercise));

  const available = exercises.filter((exercise) => !routineIds.includes(exercise.id));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;

    onAdd(selected);
    setSelected('');
  }

  return (
    <section className="routine" aria-labelledby="routine-heading">
      <h3 id="routine-heading">Routine</h3>

      {routine.length === 0 ? (
        <p className="routine-empty">No exercises assigned yet.</p>
      ) : (
        <ul className="routine-list">
          {routine.map((exercise) => (
            <li key={exercise.id}>
              <span>{exercise.name}</span>
              <button
                type="button"
                className="remove"
                onClick={() => onRemove(exercise.id)}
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
      ) : available.length === 0 ? (
        <p className="routine-empty">All exercises are in the routine.</p>
      ) : (
        <form className="routine-add" onSubmit={handleSubmit}>
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            aria-label="Exercise to add"
          >
            <option value="">Add exercise…</option>
            {available.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
          <button type="submit" disabled={!selected}>
            Add
          </button>
        </form>
      )}
    </section>
  );
}
