import { useState, type FormEvent } from 'react';
import { normalizeName } from '../lib/normalize';
import {
  GROUPS,
  METRICS,
  type Exercise,
  type ExerciseDraft,
  type ExercisePatch,
  type Group,
  type Metric,
} from '../types';
import { Dialog } from './Dialog';
import { ExerciseForm } from './ExerciseForm';

interface Props {
  open: boolean;
  exercises: Exercise[];
  onAdd: (draft: ExerciseDraft) => Promise<void>;
  onUpdate: (id: string, patch: ExercisePatch) => Promise<void>;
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
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');
  const [metric, setMetric] = useState<Metric>('reps');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  function cancelEdit() {
    setEditingId(null);
    setName('');
    setGroup('');
    setDescription('');
    setMetric('reps');
    setError('');
  }

  function startEdit(exercise: Exercise) {
    setAdding(false);
    setEditingId(exercise.id);
    setName(exercise.name);
    setGroup(exercise.group ?? '');
    setDescription(exercise.description ?? '');
    setMetric(exercise.metric);
    setError('');
  }

  function startAdd() {
    if (editingId) cancelEdit();
    setAdding(true);
  }

  function handleClose() {
    cancelEdit();
    setAdding(false);
    onClose();
  }

  async function handleAdd(draft: ExerciseDraft) {
    await onAdd(draft);
    setAdding(false);
  }

  function handleDelete(exercise: Exercise) {
    if (editingId === exercise.id) cancelEdit();
    onDelete(exercise);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId || pending) return;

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

    const trimmedDescription = description.trim();

    setPending(true);
    setError('');

    try {
      await onUpdate(editingId, {
        name: trimmedName,
        group: group || null,
        description: trimmedDescription || null,
        metric,
      });
      cancelEdit();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save exercise');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} title="Manage exercises" onClose={handleClose}>
      {adding ? (
        <ExerciseForm
          onAdd={handleAdd}
          onCancel={() => setAdding(false)}
          takenNames={exercises.map((exercise) => exercise.name)}
        />
      ) : (
        <button type="button" className="ghost small manage-add" onClick={startAdd}>
          New exercise
        </button>
      )}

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

                    <label className="field">
                      <span>Default metric</span>
                      <select
                        value={metric}
                        onChange={(event) => setMetric(event.target.value as Metric)}
                      >
                        {METRICS.map((option) => (
                          <option key={option} value={option}>
                            {option === 'reps' ? 'Reps and sets' : 'Time'}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="dialog-actions split">
                      <button type="button" className="ghost" onClick={cancelEdit}>
                        Cancel
                      </button>
                      <button type="submit" disabled={pending}>
                        {pending ? 'Saving…' : 'Save'}
                      </button>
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
