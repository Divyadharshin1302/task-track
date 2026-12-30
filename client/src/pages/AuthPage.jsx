import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

// Login and register share one form; register just has an extra name field.
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { authenticate, error: sessionError } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authenticate(mode, form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth card">
      <h1>{isRegister ? 'Create account' : 'Log in'}</h1>
      {(error || sessionError) && <p className="error" role="alert">{error || sessionError}</p>}
      <form onSubmit={submit}>
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={change} required maxLength={50} />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={change} required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            required
            minLength={isRegister ? 8 : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </label>
        <button disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Register' : 'Log in'}</button>
      </form>
      <p>
        {isRegister ? (
          <>Already have an account? <Link to="/login">Log in</Link></>
        ) : (
          <>New here? <Link to="/register">Create an account</Link></>
        )}
      </p>
    </main>
  );
}
