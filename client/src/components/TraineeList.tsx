import type { Trainee } from '../types';

interface Props {
  items: Trainee[];
  onRequestRemove: (id: string) => void;
}

export function TraineeList({ items, onRequestRemove }: Props) {
  if (items.length === 0) {
    return <p className="empty">No trainees yet.</p>;
  }

  return (
    <ul className="list">
      {items.map((trainee) => {
        const meta = [trainee.dni, trainee.email, trainee.notes].filter(Boolean).join(' · ');

        return (
          <li key={trainee.id}>
            <div className="row-main">
              <span className="row-title">{trainee.name}</span>
              {meta && <span className="row-meta">{meta}</span>}
            </div>
            <button
              type="button"
              className="remove"
              onClick={() => onRequestRemove(trainee.id)}
              aria-label={`Remove ${trainee.name}`}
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
