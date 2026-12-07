import { useState } from 'react';
import PasswordInput from '../../common/PasswordInput';
import { login, useAuth } from '../../../services/staffStore';

/**
 * Staff login form. Accounts are created by an administrator on the server.
 * Props: onLoggedIn({ mustChangePassword })
 */
export default function LoginScreen({ onLoggedIn }) {
  const { notice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await login(username, password);
    if (!result.ok) return setError(result.error);
    setError('');
    setPassword('');
    onLoggedIn?.({ mustChangePassword: result.mustChangePassword });
  }

  return (
    <section className="login-screen" aria-label="Clinic staff login">
      <form className="login-panel" onSubmit={handleSubmit}>
        <div className="login-emblem" aria-hidden="true">✚</div>
        <h1>Clinic Staff Login</h1>
        <p>Sign in with your assigned staff account. Your role determines which workspace opens.</p>
        <label htmlFor="loginUsername">
          Username
          <input id="loginUsername" type="text" autoComplete="username" required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label htmlFor="loginPassword">
          Password
          <PasswordInput id="loginPassword" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit">Log In</button>
        <div className="login-error" role="alert" aria-live="polite">{error || notice}</div>
      </form>
    </section>
  );
}
