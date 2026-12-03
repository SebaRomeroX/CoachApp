import { useState, type FormEvent } from 'react';
import { normalizeName } from '../lib/normalize';
import { GROUPS, type ExerciseDraft, type Group } from '../types';

interface Props {
  onAdd: (draft: ExerciseDraft) => void;
  onCancel?: () => void;
  takenNames: string[];
}

export function ExerciseForm({ onAdd, onCancel, takenNames }: Props) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (takenNames.some((taken) => normalizeName(taken) === normalizeName(trimmedName))) {
      setError('An exercise with that name already exists.');
      return;
    }

    const trimmedDescription = description.trim();

    onAdd({
      name: trimmedName,
      ...(group ? { group } : {}),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
    });

    setName('');
    setGroup('');
    setDescription('');
    setError('');
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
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
        <select value={group} onChange={(event) => setGroup(event.target.value as Group | '')}>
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

      <div className={onCancel ? 'dialog-actions split' : 'dialog-actions'}>
        {onCancel && (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit">Add exercise</button>
      </div>
    </form>
  );
}
