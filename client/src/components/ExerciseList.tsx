import type { Exercise } from '../types';

interface Props {
  items: Exercise[];
  onRequestRemove: (id: string) => void;
}

export function ExerciseList({ items, onRequestRemove }: Props) {
  if (items.length === 0) {
    return <p className="empty">No exercises yet.</p>;
  }

  return (
    <ul className="list">
      {items.map((exercise) => {
        const meta = [exercise.group, exercise.description].filter(Boolean).join(' · ');

        return (
          <li key={exercise.id}>
            <div className="row-main">
              <span className="row-title">{exercise.name}</span>
              {meta && <span className="row-meta">{meta}</span>}
            </div>
            <button
              type="button"
              className="remove"
              onClick={() => onRequestRemove(exercise.id)}
              aria-label={`Remove ${exercise.name}`}
              title="Remove"
            >
              ×
            </button>
          </li>
        );
      })}
    </ul>
  );
}
