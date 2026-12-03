import { useState, type FormEvent } from 'react';
import type { TraineeDraft } from '../types';

interface Props {
  onAdd: (draft: TraineeDraft) => void;
  onCancel: () => void;
}

export function TraineeForm({ onAdd, onCancel }: Props) {
  const [name, setName] = useState('');
  const [dni, setDni] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedDni = dni.trim();
    if (!trimmedName || !trimmedDni) return;

    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();

    onAdd({
      name: trimmedName,
      dni: trimmedDni,
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
    });

    setName('');
    setDni('');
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
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit">Add trainee</button>
      </div>
    </form>
  );
}
