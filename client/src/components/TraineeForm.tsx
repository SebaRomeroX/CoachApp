import { useState, type FormEvent } from 'react';
import type { TraineeDraft } from '../types';

interface Props {
  onAdd: (draft: TraineeDraft) => void;
}

export function TraineeForm({ onAdd }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) return;

    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();

    onAdd({
      name: trimmedName,
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });

    setName('');
    setEmail('');
    setNotes('');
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

      <button type="submit">Add trainee</button>
    </form>
  );
}
