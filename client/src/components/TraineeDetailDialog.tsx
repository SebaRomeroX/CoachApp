import { useDialog } from '../lib/useDialog';
import type { Trainee } from '../types';

interface Props {
  trainee: Trainee | null;
  onClose: () => void;
  onDelete: (trainee: Trainee) => void;
}

export function TraineeDetailDialog({ trainee, onClose, onDelete }: Props) {
  const ref = useDialog(trainee !== null);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="trainee-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {trainee && (
        <>
          <h2 id="trainee-title" className="dialog-title">
            {trainee.name}
          </h2>

          <dl className="details">
            <div>
              <dt>DNI</dt>
              <dd>{trainee.dni || '—'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{trainee.email || '—'}</dd>
            </div>
            <div>
              <dt>Notes</dt>
              <dd>{trainee.notes || '—'}</dd>
            </div>
            <div>
              <dt>Added</dt>
              <dd>{new Date(trainee.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>

          <div className="dialog-actions split">
            <button type="button" className="ghost danger-text" onClick={() => onDelete(trainee)}>
              Delete
            </button>
            <button type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
