import { useState, type FormEvent } from 'react';
import { normalizeName } from '../lib/normalize';
import { METRICS, type ExerciseDraft, type Group, type Metric } from '../types';

interface Props {
  onAdd: (draft: ExerciseDraft) => Promise<void>;
  onCancel?: () => void;
  takenNames: string[];
  groups: string[];
}

export function ExerciseForm({ onAdd, onCancel, takenNames, groups }: Props) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');
  const [metric, setMetric] = useState<Metric>('reps');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (takenNames.some((taken) => normalizeName(taken) === normalizeName(trimmedName))) {
      setError('An exercise with that name already exists.');
      return;
    }

    const trimmedDescription = description.trim();

    setPending(true);
    setError('');

    try {
      await onAdd({
        name: trimmedName,
        ...(group ? { group } : {}),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        metric,
      });

      setName('');
      setGroup('');
      setDescription('');
      setMetric('reps');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not add exercise');
    } finally {
      setPending(false);
    }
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
        <select value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
          {METRICS.map((option) => (
            <option key={option} value={option}>
              {option === 'reps' ? 'Reps and sets' : 'Time'}
            </option>
          ))}
        </select>
      </label>

      <div className={onCancel ? 'dialog-actions split' : 'dialog-actions'}>
        {onCancel && (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add exercise'}
        </button>
      </div>
    </form>
  );
}
