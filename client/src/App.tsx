import { useEffect, useState } from 'react';
import { api } from './api';
import { LoginScreen } from './pages/LoginScreen';
import { Workspace } from './pages/Workspace';

type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; email: string };

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    api
      .me()
      .then((session) => {
        if (active) setAuth({ status: 'authenticated', email: session.email });
      })
      .catch(() => {
        if (active) setAuth({ status: 'anonymous' });
      });

    return () => {
      active = false;
    };
  }, []);

  if (auth.status === 'loading') {
    return <p className="empty boot">Loading…</p>;
  }

  if (auth.status === 'anonymous') {
    return <LoginScreen onLogin={(email) => setAuth({ status: 'authenticated', email })} />;
  }

  return <Workspace email={auth.email} onLogout={() => setAuth({ status: 'anonymous' })} />;
}
