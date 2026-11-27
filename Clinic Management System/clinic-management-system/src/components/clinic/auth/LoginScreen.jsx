import { useState } from 'react';
import { login, useAuth } from '../../../services/staffStore';

/**
 * Staff login form. Props: onLoggedIn({ usedDefaultPassword })
 * Prototype accounts: admin / clinician, default password 123456.
 */
export default function LoginScreen({ onLoggedIn }) {
  const { notice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const result = login(username, password);
    if (!result.ok) return setError(result.error);
    setError('');
    onLoggedIn?.({ usedDefaultPassword: result.usedDefaultPassword });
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
          <input id="loginPassword" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit">Log In</button>
        <div className="login-error" role="alert" aria-live="polite">{error || notice}</div>
        <p className="login-hint">
          Prototype only · Initial accounts: <strong>admin</strong> or <strong>clinician</strong> · Default password: <strong>123456</strong>
        </p>
      </form>
    </section>
  );
}
