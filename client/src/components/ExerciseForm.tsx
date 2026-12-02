import { useState, type FormEvent } from 'react';
import { GROUPS, type ExerciseDraft, type Group } from '../types';

interface Props {
  onAdd: (draft: ExerciseDraft) => void;
}

export function ExerciseForm({ onAdd }: Props) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState<Group | ''>('');
  const [description, setDescription] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) return;

    const trimmedDescription = description.trim();

    onAdd({
      name: trimmedName,
      ...(group ? { group } : {}),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
    });

    setName('');
    setGroup('');
    setDescription('');
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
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

      <button type="submit">Add exercise</button>
    </form>
  );
}
