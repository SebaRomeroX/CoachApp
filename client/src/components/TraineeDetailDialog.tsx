import { useState, type FormEvent } from 'react';
import { useDialog } from '../lib/useDialog';
import type { Exercise, RoutineItem, Trainee } from '../types';
import { RoutineSection } from './RoutineSection';

interface Props {
  trainee: Trainee | null;
  exercises: Exercise[];
  onClose: () => void;
  onDelete: (trainee: Trainee) => void;
  onSave: (trainee: Trainee) => void;
}

export function TraineeDetailDialog({ trainee, exercises, onClose, onDelete, onSave }: Props) {
  const ref = useDialog(trainee !== null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(trainee?.name ?? '');
  const [dni, setDni] = useState(trainee?.dni ?? '');
  const [email, setEmail] = useState(trainee?.email ?? '');
  const [notes, setNotes] = useState(trainee?.notes ?? '');

  function cancelEdit() {
    setName(trainee?.name ?? '');
    setDni(trainee?.dni ?? '');
    setEmail(trainee?.email ?? '');
    setNotes(trainee?.notes ?? '');
    setEditing(false);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trainee) return;

    const trimmedName = name.trim();
    const trimmedDni = dni.trim();
    if (!trimmedName || !trimmedDni) return;

    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();

    const updated: Trainee = { ...trainee, name: trimmedName, dni: trimmedDni };
    if (trimmedEmail) updated.email = trimmedEmail;
    else delete updated.email;
    if (trimmedNotes) updated.notes = trimmedNotes;
    else delete updated.notes;

    onSave(updated);
    setEditing(false);
  }

  function addToRoutine(item: RoutineItem) {
    if (!trainee) return;

    const routine = trainee.routine ?? [];
    if (routine.some((existing) => existing.exerciseId === item.exerciseId)) return;

    onSave({ ...trainee, routine: [...routine, item] });
  }

  function updateRoutineItem(exerciseId: string, item: RoutineItem) {
    if (!trainee) return;

    onSave({
      ...trainee,
      routine: (trainee.routine ?? []).map((existing) =>
        existing.exerciseId === exerciseId ? item : existing,
      ),
    });
  }

  function removeFromRoutine(exerciseId: string) {
    if (!trainee) return;

    onSave({
      ...trainee,
      routine: (trainee.routine ?? []).filter((item) => item.exerciseId !== exerciseId),
    });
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
                onChange={(event) => setDni(event.target.value)}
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

            <div className="dialog-actions split">
              <button type="button" className="ghost" onClick={cancelEdit}>
                Cancel
              </button>
              <button type="submit">Save</button>
            </div>
          </form>
        ) : (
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

            <RoutineSection
              exercises={exercises}
              routine={trainee.routine ?? []}
              onAdd={addToRoutine}
              onUpdate={updateRoutineItem}
              onRemove={removeFromRoutine}
            />

            <div className="dialog-actions split">
              <button
                type="button"
                className="ghost danger-text"
                onClick={() => onDelete(trainee)}
              >
                Delete
              </button>
              <div className="dialog-actions">
                <button type="button" className="ghost" onClick={() => setEditing(true)}>
                  Edit
                </button>
                <button type="button" onClick={onClose}>
                  Close
                </button>
              </div>
            </div>
          </>
        ))}
    </dialog>
  );
}
