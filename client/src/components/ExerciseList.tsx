import type { Exercise } from '../types';

interface Props {
  items: Exercise[];
}

export function ExerciseList({ items }: Props) {
  if (items.length === 0) {
    return <p className="empty">No exercises yet.</p>;
  }

  return (
    <ul className="list exercise-list">
      {items.map((exercise) => {
        const meta = [exercise.group, exercise.description].filter(Boolean).join(' · ');

        return (
          <li key={exercise.id}>
            <div className="row-main">
              <span className="row-title">{exercise.name}</span>
              {meta && <span className="row-meta">{meta}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
