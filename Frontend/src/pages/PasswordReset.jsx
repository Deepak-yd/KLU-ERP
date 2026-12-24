import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import API_BASE_URL from '../config';

const PasswordReset = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (token && newPassword !== confirmation) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/password-reset/${token ? 'confirm' : 'request'}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(token
            ? { token, newPassword }
            : { accountIdentifier }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Password reset request failed.');
      }
      setMessage(data.message);
      setAccountIdentifier('');
      setNewPassword('');
      setConfirmation('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the password reset service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="spatial-scene min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050507] p-6">
      <section className="glass w-full max-w-lg rounded-3xl border border-primary/10 bg-white dark:bg-white/5 p-8 sm:p-12 shadow-2xl">
        <p className="text-xs font-black uppercase tracking-[0.3em] text-primary">Account recovery</p>
        <h1 className="mt-3 text-3xl font-black text-slate-900 dark:text-white">
          {token ? 'Choose a new password' : 'Reset your password'}
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          {token
            ? 'Use at least 12 characters. This one-time link expires after 30 minutes.'
            : 'Enter your student ID or registered email. If it matches an account, we will email a reset link.'}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-5">
          {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-green-500/10 p-4 text-sm text-green-700">{message}</p>}

          {!token ? (
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              Student ID or registered email
              <input
                type="text"
                autoComplete="username"
                required
                value={accountIdentifier}
                onChange={(event) => setAccountIdentifier(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-primary"
              />
            </label>
          ) : (
            <>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-primary"
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-primary"
                />
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary px-6 py-4 font-bold text-white disabled:opacity-60"
          >
            {loading ? 'Please wait...' : token ? 'Set new password' : 'Email reset link'}
          </button>
        </form>

        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-primary hover:underline">
          Return to login
        </Link>
      </section>
    </main>
  );
};

export default PasswordReset;
