import { useEffect, useState } from 'react';
import { api, type AuthSession } from './api';
import { LoginScreen } from './pages/LoginScreen';
import { TraineeHome } from './pages/TraineeHome';
import { Workspace } from './pages/Workspace';

type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; session: AuthSession };

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    api
      .me()
      .then((session) => {
        if (active) setAuth({ status: 'authenticated', session });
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
    return (
      <LoginScreen
        onLogin={(session) => setAuth({ status: 'authenticated', session })}
      />
    );
  }

  if (auth.session.role === 'trainee') {
    return (
      <TraineeHome
        name={auth.session.name}
        onLogout={() => setAuth({ status: 'anonymous' })}
      />
    );
  }

  return (
    <Workspace
      email={auth.session.email}
      onLogout={() => setAuth({ status: 'anonymous' })}
    />
  );
}
