import { useState, type FormEvent } from 'react';
import { cleanDni, isValidDni } from '../lib/dni';
import type { TraineeDraft } from '../types';

interface Props {
  onAdd: (draft: TraineeDraft) => Promise<void>;
  onCancel: () => void;
  takenDnis: string[];
}

export function TraineeForm({ onAdd, onCancel, takenDnis }: Props) {
  const [name, setName] = useState('');
  const [dni, setDni] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const trimmedName = name.trim();
    const trimmedDni = dni.trim();
    if (!trimmedName) return;

    if (!isValidDni(trimmedDni)) {
      setError('DNI must be exactly 8 digits.');
      return;
    }
    if (takenDnis.includes(trimmedDni)) {
      setError('A trainee with that DNI already exists.');
      return;
    }

    const trimmedEmail = email.trim();
    const trimmedNotes = notes.trim();

    setPending(true);
    setError('');

    try {
      await onAdd({
        name: trimmedName,
        dni: trimmedDni,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      });

      setName('');
      setDni('');
      setEmail('');
      setNotes('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not add trainee');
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
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" disabled={pending}>
          {pending ? 'Adding…' : 'Add trainee'}
        </button>
      </div>
    </form>
  );
}
