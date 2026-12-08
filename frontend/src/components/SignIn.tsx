import { useEffect, useState } from 'react';
import type { UserManager } from 'oidc-client-ts';
import App from '../App';
import { loadSession } from '../services/auth';

export function SignIn({ manager }: { manager: UserManager }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const expire = () => setSignedIn(false);
    manager.events.addAccessTokenExpired(expire);
    void loadSession(manager).then(
      (user) => {
        if (active) setSignedIn(Boolean(user?.access_token && !user.expired));
      },
      () => {
        if (!active) return;
        setError('Не вдалося завершити вхід. Спробуйте ще раз.');
        setSignedIn(false);
      },
    );
    return () => {
      active = false;
      manager.events.removeAccessTokenExpired(expire);
    };
  }, [manager]);

  async function signIn() {
    setBusy(true);
    setError('');
    try {
      await manager.signinRedirect({ prompt: 'login' });
    } catch {
      setError('Не вдалося відкрити сторінку входу.');
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await manager.removeUser();
      setSignedIn(false);
      setError('');
    } catch {
      setError('Не вдалося завершити сесію застосунку.');
    }
  }

  if (signedIn) return <App onSignOut={signOut} authError={error} />;

  return (
    <main className="workspace">
      <h1>Task Manager</h1>
      {signedIn === null ? <p role="status">Перевіряємо сесію…</p> : (
        <button className="button primary" disabled={busy} onClick={() => void signIn()}>Увійти</button>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
