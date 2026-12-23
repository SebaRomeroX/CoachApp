import { useState, type FormEvent } from 'react';
import { api } from '../api';
import type {
  ExerciseFeedback,
  FeedbackDifficulty,
  FeedbackLike,
  FeedbackPatch,
} from '../types';

interface Props {
  exerciseId: string;
  initial?: ExerciseFeedback;
  onSaved: (feedback: ExerciseFeedback) => void;
}

const LIKE_OPTIONS: { value: FeedbackLike; label: string }[] = [
  { value: 'like', label: 'Like' },
  { value: 'dislike', label: 'Dislike' },
];

const DIFFICULTY_OPTIONS: { value: FeedbackDifficulty; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'fine', label: 'Fine' },
  { value: 'hard', label: 'Hard' },
];

export function ExerciseFeedbackForm({ exerciseId, initial, onSaved }: Props) {
  const [like, setLike] = useState<FeedbackLike | null>(initial?.like ?? null);
  const [difficulty, setDifficulty] = useState<FeedbackDifficulty | null>(
    initial?.difficulty ?? null,
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [savedNote, setSavedNote] = useState(initial?.note ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');

  async function save(patch: FeedbackPatch): Promise<boolean> {
    setStatus('saving');
    setError('');

    try {
      const updated = await api.updateFeedback(exerciseId, patch);
      onSaved({
        exerciseId,
        like: updated.like ?? null,
        difficulty: updated.difficulty ?? null,
        note: updated.note ?? null,
        updatedAt: updated.updatedAt ?? null,
      });
      setStatus('saved');
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save feedback');
      setStatus('idle');
      return false;
    }
  }

  async function chooseLike(next: FeedbackLike) {
    if (like === next) return;
    const previous = like;
    setLike(next);
    if (!(await save({ like: next }))) setLike(previous);
  }

  async function chooseDifficulty(next: FeedbackDifficulty) {
    if (difficulty === next) return;
    const previous = difficulty;
    setDifficulty(next);
    if (!(await save({ difficulty: next }))) setDifficulty(previous);
  }

  async function saveNote() {
    const trimmed = note.trim();
    if (trimmed === savedNote) {
      if (note !== trimmed) setNote(trimmed);
      return;
    }

    setNote(trimmed);
    if (await save({ note: trimmed || null })) setSavedNote(trimmed);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form className="rating-form" onSubmit={handleSubmit}>
      <div className="rating-field">
        <span className="rating-label">Like</span>
        <div className="rating-options" role="group" aria-label="Like">
          {LIKE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={like === option.value ? 'rating-choice selected' : 'rating-choice ghost'}
              aria-pressed={like === option.value}
              onClick={() => void chooseLike(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rating-field">
        <span className="rating-label">Difficulty</span>
        <div className="rating-options" role="group" aria-label="Difficulty">
          {DIFFICULTY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={
                difficulty === option.value ? 'rating-choice selected' : 'rating-choice ghost'
              }
              aria-pressed={difficulty === option.value}
              onClick={() => void chooseDifficulty(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <label className="rating-field">
        <span className="rating-label">Note</span>
        <input
          className="rating-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            if (error) setError('');
          }}
          onBlur={() => void saveNote()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          placeholder="Optional"
          maxLength={500}
          autoComplete="off"
        />
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {status !== 'idle' && !error && (
        <span className="rating-status">{status === 'saving' ? 'Saving…' : 'Saved'}</span>
      )}
    </form>
  );
}
