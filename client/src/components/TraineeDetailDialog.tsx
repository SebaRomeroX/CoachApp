import { useState, type FormEvent } from 'react';
import { cleanDni, isValidDni } from '../lib/dni';
import { useDialog } from '../lib/useDialog';
import type { Exercise, RoutineItem, Trainee, TraineePatch } from '../types';
import { ChatSection } from './ChatSection';
import { RoutineSection } from './RoutineSection';

interface Props {
  trainee: Trainee | null;
  exercises: Exercise[];
  takenDnis: string[];
  onClose: () => void;
  onDelete: (trainee: Trainee) => void;
  onSave: (id: string, patch: TraineePatch) => Promise<void>;
  onTraineeUpdated: (trainee: Trainee) => void;
  onMarkFeedbackSeen: (exerciseId: string) => void;
  onAddRoutineItem: (item: RoutineItem) => Promise<void>;
  onUpdateRoutineItem: (exerciseId: string, item: RoutineItem) => Promise<void>;
  onRemoveRoutineItem: (exerciseId: string) => Promise<void>;
}

export function TraineeDetailDialog({
  trainee,
  exercises,
  takenDnis,
  onClose,
  onDelete,
  onSave,
  onTraineeUpdated,
  onMarkFeedbackSeen,
  onAddRoutineItem,
  onUpdateRoutineItem,
  onRemoveRoutineItem,
}: Props) {
  const ref = useDialog(trainee !== null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(trainee?.name ?? '');
  const [dni, setDni] = useState(trainee?.dni ?? '');
  const [email, setEmail] = useState(trainee?.email ?? '');
  const [notes, setNotes] = useState(trainee?.notes ?? '');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  function cancelEdit() {
    setName(trainee?.name ?? '');
    setDni(trainee?.dni ?? '');
    setEmail(trainee?.email ?? '');
    setNotes(trainee?.notes ?? '');
    setError('');
    setEditing(false);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trainee || pending) return;

    const trimmedName = name.trim();
    const trimmedDni = dni.trim();
    if (!trimmedName) return;

    if (!isValidDni(trimmedDni)) {
      setError('DNI must be exactly 8 digits.');
      return;
    }
    if (takenDnis.some((other) => other !== trainee.dni && other === trimmedDni)) {
      setError('A trainee with that DNI already exists.');
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();

    setPending(true);
    setError('');

    try {
      await onSave(trainee.id, {
        name: trimmedName,
        dni: trimmedDni,
        email: trimmedEmail || null,
        notes: trimmedNotes || null,
      });
      setEditing(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save trainee');
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="trainee-title"
      onCancel={(event) => {
        event.preventDefault();
        if (editing) cancelEdit();
        else onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      {trainee &&
        (editing ? (
          <form className="form" onSubmit={handleSave}>
            <h2 id="trainee-title" className="dialog-title">
              Edit trainee
            </h2>

            <label className="field">
              <span>Name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="off"
                required
              />
            </label>

            <label className="field">
              <span>DNI</span>
              <input
                value={dni}
                onChange={(event) => {
                  setDni(cleanDni(event.target.value));
                  if (error) setError('');
                }}
                inputMode="numeric"
                pattern="[0-9]{8}"
                title="8 digits"
                maxLength={8}
                autoComplete="off"
                required
              />
            </label>

            <label className="field">
              <span>
                Email <em>optional</em>
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="off"
              />
            </label>

            <label className="field">
              <span>
                Notes <em>optional</em>
              </span>
              <input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                autoComplete="off"
              />
            </label>

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div className="dialog-actions split">
              <button
                type="button"
                className="ghost danger-text"
                onClick={() => onDelete(trainee)}
                disabled={pending}
              >
                Delete
              </button>
              <div className="dialog-actions">
                <button type="button" className="ghost" onClick={cancelEdit}>
                  Cancel
                </button>
                <button type="submit" disabled={pending}>
                  {pending ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="dialog-head">
              <h2 id="trainee-title" className="dialog-title">
                {trainee.name}
              </h2>
              <button type="button" className="ghost small" onClick={() => setEditing(true)}>
                Edit
              </button>
            </div>

            <div className="details">
              <p className="detail-line">{trainee.dni}</p>
              {trainee.email && <p className="detail-line">{trainee.email}</p>}
              {trainee.notes && <p className="detail-line">{`"${trainee.notes}"`}</p>}
              <p className="detail-line detail-added">
                <span className="detail-key">Added</span>{' '}
                {new Date(trainee.createdAt).toLocaleDateString()}
              </p>
            </div>

            <RoutineSection
              exercises={exercises}
              routine={trainee.routine ?? []}
              feedback={trainee.feedback ?? []}
              onMarkFeedbackSeen={onMarkFeedbackSeen}
              onAdd={onAddRoutineItem}
              onUpdate={onUpdateRoutineItem}
              onRemove={onRemoveRoutineItem}
            />

            <ChatSection
              role="coach"
              traineeId={trainee.id}
              initialMessages={trainee.messages ?? []}
              onTraineeUpdated={onTraineeUpdated}
            />

            <div className="dialog-actions dialog-footer">
              <button type="button" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ))}
    </dialog>
  );
}
