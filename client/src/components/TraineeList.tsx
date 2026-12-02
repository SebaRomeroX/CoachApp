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
    <ul className="chips">
      {items.map((trainee) => (
        <li key={trainee.id}>
          <button type="button" className="chip" onClick={() => onSelect(trainee.id)}>
            {trainee.name}
          </button>
        </li>
      ))}
    </ul>
  );
}
