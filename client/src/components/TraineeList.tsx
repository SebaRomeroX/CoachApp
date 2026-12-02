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
    <ul className="list">
      {items.map((trainee) => {
        const meta = [trainee.dni, trainee.email, trainee.notes].filter(Boolean).join(' · ');

        return (
          <li key={trainee.id}>
            <button type="button" className="row" onClick={() => onSelect(trainee.id)}>
              <span className="row-title">{trainee.name}</span>
              {meta && <span className="row-meta">{meta}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
