import { useEffect, useState, type FormEvent } from 'react';
import { normalizeName } from '../lib/normalize';
import {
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
  groups: string[];
  onAdd: (draft: ExerciseDraft) => Promise<void>;
  onUpdate: (id: string, patch: ExercisePatch) => Promise<void>;
  onDelete: (exercise: Exercise) => void;
  onAddGroup: (name: string) => Promise<void>;
  onDeleteGroup: (group: string) => void;
  onClose: () => void;
}

export function ManageExercisesDialog({
  open,
  exercises,
  groups,
  onAdd,
  onUpdate,
  onDelete,
  onAddGroup,
  onDeleteGroup,
  onClose,
}: Props) {
  const [adding, setAdding] = useState(false);
  const [managingGroups, setManagingGroups] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');
  const [metric, setMetric] = useState<Metric>('reps');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupError, setGroupError] = useState('');
  const [groupPending, setGroupPending] = useState(false);

  useEffect(() => {
    if (group && !groups.includes(group)) setGroup('');
  }, [groups, group]);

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
    setManagingGroups(false);
    setEditingId(exercise.id);
    setName(exercise.name);
    setGroup(exercise.group ?? '');
    setDescription(exercise.description ?? '');
    setMetric(exercise.metric);
    setError('');
  }

  function startAdd() {
    if (editingId) cancelEdit();
    setManagingGroups(false);
    setAdding(true);
  }

  function toggleGroups() {
    if (!managingGroups) {
      if (editingId) cancelEdit();
      setAdding(false);
      setManagingGroups(true);
    } else {
      setManagingGroups(false);
    }
  }

  function handleClose() {
    cancelEdit();
    setAdding(false);
    setManagingGroups(false);
    setGroupName('');
    setGroupError('');
    onClose();
  }

  async function handleAdd(draft: ExerciseDraft) {
    await onAdd(draft);
    setAdding(false);
  }

  async function handleGroupSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (groupPending) return;

    const trimmed = groupName.trim();
    if (!trimmed) return;

    if (groups.some((existing) => normalizeName(existing) === normalizeName(trimmed))) {
      setGroupError('That group already exists.');
      return;
    }

    setGroupPending(true);
    setGroupError('');

    try {
      await onAddGroup(trimmed);
      setGroupName('');
    } catch (caught) {
      setGroupError(caught instanceof Error ? caught.message : 'Could not add group');
    } finally {
      setGroupPending(false);
    }
  }

  function handleDeleteGroup(groupToDelete: string) {
    setGroupError('');
    onDeleteGroup(groupToDelete);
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
          groups={groups}
        />
      ) : (
        <div className="manage-toolbar">
          <button type="button" className="ghost small" onClick={startAdd}>
            New exercise
          </button>
          <button
            type="button"
            className="ghost small"
            onClick={toggleGroups}
            aria-expanded={managingGroups}
          >
            {managingGroups ? 'Hide groups' : 'Manage groups'}
          </button>
        </div>
      )}

      {managingGroups && (
        <section className="group-manager" aria-labelledby="groups-editor-heading">
          <h3 id="groups-editor-heading" className="group-heading">
            Groups
          </h3>

          {groups.length === 0 ? (
            <p className="empty">No groups yet.</p>
          ) : (
            <ul className="group-list">
              {groups.map((groupOption) => (
                <li key={groupOption}>
                  <span className="row-title">{groupOption}</span>
                  <button
                    type="button"
                    className="remove"
                    onClick={() => handleDeleteGroup(groupOption)}
                    aria-label={`Delete group ${groupOption}`}
                    title="Delete"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form className="group-form" onSubmit={handleGroupSubmit}>
            <input
              value={groupName}
              onChange={(event) => {
                setGroupName(event.target.value);
                if (groupError) setGroupError('');
              }}
              placeholder="New group"
              aria-label="New group"
              autoComplete="off"
              maxLength={30}
              required
            />
            <button type="submit" disabled={groupPending}>
              {groupPending ? 'Adding…' : 'Add'}
            </button>
          </form>

          {groupError && (
            <p className="error add-group-error" role="alert">
              {groupError}
            </p>
          )}
        </section>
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
                        {groups.map((option) => (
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
                  className="ghost small"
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
