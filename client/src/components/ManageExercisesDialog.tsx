import { useState, type FormEvent } from 'react';
import { normalizeName } from '../lib/normalize';
import { GROUPS, type Exercise, type ExerciseDraft, type Group } from '../types';
import { Dialog } from './Dialog';
import { ExerciseForm } from './ExerciseForm';

interface Props {
  open: boolean;
  exercises: Exercise[];
  onAdd: (draft: ExerciseDraft) => boolean;
  onUpdate: (exercise: Exercise) => void;
  onDelete: (exercise: Exercise) => void;
  onClose: () => void;
}

export function ManageExercisesDialog({
  open,
  exercises,
  onAdd,
  onUpdate,
  onDelete,
  onClose,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  function cancelEdit() {
    setEditingId(null);
    setName('');
    setGroup('');
    setDescription('');
    setError('');
  }

  function startEdit(exercise: Exercise) {
    setEditingId(exercise.id);
    setName(exercise.name);
    setGroup(exercise.group ?? '');
    setDescription(exercise.description ?? '');
    setError('');
  }

  function handleClose() {
    cancelEdit();
    onClose();
  }

  function handleDelete(exercise: Exercise) {
    if (editingId === exercise.id) cancelEdit();
    onDelete(exercise);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;

    const trimmedName = name.trim();
    if (!trimmedName) return;

    const duplicate = exercises.some(
      (exercise) =>
        exercise.id !== editingId && normalizeName(exercise.name) === normalizeName(trimmedName),
    );
    if (duplicate) {
      setError('An exercise with that name already exists.');
      return;
    }

    const original = exercises.find((exercise) => exercise.id === editingId);
    if (!original) return;

    const updated: Exercise = { ...original, name: trimmedName };
    if (group) updated.group = group;
    else delete updated.group;

    const trimmedDescription = description.trim();
    if (trimmedDescription) updated.description = trimmedDescription;
    else delete updated.description;

    onUpdate(updated);
    cancelEdit();
  }

  return (
    <Dialog open={open} title="Manage exercises" onClose={handleClose}>
      <ExerciseForm onAdd={onAdd} takenNames={exercises.map((exercise) => exercise.name)} />

      {exercises.length === 0 ? (
        <p className="empty">No exercises yet.</p>
      ) : (
        <ul className="list manage-list">
          {exercises.map((exercise) => {
            if (editingId === exercise.id) {
              return (
                <li key={exercise.id}>
                  <form className="form inline-edit" onSubmit={handleSave}>
                    <label className="field">
                      <span>Name</span>
                      <input
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          if (error) setError('');
                        }}
                        autoComplete="off"
                        aria-invalid={error ? true : undefined}
                        required
                      />
                    </label>

                    {error && (
                      <p className="error" role="alert">
                        {error}
                      </p>
                    )}

                    <label className="field">
                      <span>
                        Group <em>optional</em>
                      </span>
                      <select
                        value={group}
                        onChange={(event) => setGroup(event.target.value as Group | '')}
                      >
                        <option value="">—</option>
                        {GROUPS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="field">
                      <span>
                        Description <em>optional</em>
                      </span>
                      <input
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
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
                </li>
              );
            }

            const meta = [exercise.group, exercise.description].filter(Boolean).join(' · ');

            return (
              <li key={exercise.id}>
                <div className="row-main">
                  <span className="row-title">{exercise.name}</span>
                  {meta && <span className="row-meta">{meta}</span>}
                </div>
                <button
                  type="button"
                  className="link"
                  onClick={() => startEdit(exercise)}
                  aria-label={`Edit ${exercise.name}`}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="remove"
                  onClick={() => handleDelete(exercise)}
                  aria-label={`Delete ${exercise.name}`}
                  title="Delete"
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="dialog-actions dialog-footer">
        <button type="button" className="ghost" onClick={handleClose}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
