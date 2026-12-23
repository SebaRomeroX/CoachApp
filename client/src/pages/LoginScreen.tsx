import { useState, type FormEvent } from 'react';
import { api, type AuthSession } from '../api';
import { cleanDni, isValidDni } from '../lib/dni';

interface Props {
  onLogin: (session: AuthSession) => void;
}

type Mode = 'coach' | 'trainee';

export function LoginScreen({ onLogin }: Props) {
  const [mode, setMode] = useState<Mode>('coach');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dni, setDni] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setError('');
  }

  async function handleCoachSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError('');

    try {
      const session = await api.login(email.trim(), password);
      onLogin(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in');
      setPending(false);
    }
  }

  async function handleTraineeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const trimmedDni = dni.trim();
    if (!isValidDni(trimmedDni)) {
      setError('DNI must be exactly 8 digits.');
      return;
    }

    setPending(true);
    setError('');

    try {
      const session = await api.traineeLogin(trimmedDni);
      onLogin(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in');
      setPending(false);
    }
  }

  return (
    <main className="login">
      <h1>CoachApp</h1>

      <div className="login-switch" role="tablist" aria-label="Account type">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'coach'}
          className={mode === 'coach' ? '' : 'ghost'}
          onClick={() => switchMode('coach')}
          disabled={pending}
        >
          Coach
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'trainee'}
          className={mode === 'trainee' ? '' : 'ghost'}
          onClick={() => switchMode('trainee')}
          disabled={pending}
        >
          Trainee
        </button>
      </div>

      {mode === 'coach' ? (
        <form className="form" onSubmit={handleCoachSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError('');
              }}
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError('');
              }}
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <form className="form" onSubmit={handleTraineeSubmit}>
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

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      )}
    </main>
  );
}
