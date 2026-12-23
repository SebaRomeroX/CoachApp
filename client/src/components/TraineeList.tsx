import { hasUnseenActivity } from '../lib/feedback';
import type { Trainee } from '../types';

interface Props {
  items: Trainee[];
  onSelect: (id: string) => void;
}

export function TraineeList({ items, onSelect }: Props) {
  if (items.length === 0) {
    return <p className="empty">No trainees yet.</p>;
  }

  return (
    <ul className="list trainee-list">
      {items.map((trainee) => (
        <li key={trainee.id}>
          <button type="button" className="row" onClick={() => onSelect(trainee.id)}>
            <span className="row-title-row">
              <span className="row-title">{trainee.name}</span>
              {hasUnseenActivity(trainee) && (
                <span
                  className="notification-dot"
                  aria-label="New activity from trainee"
                  title="New activity from trainee"
                />
              )}
            </span>
            {trainee.notes && <span className="row-meta">{trainee.notes}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
