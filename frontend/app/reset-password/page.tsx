'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../lib/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const token = new URLSearchParams(url.hash.slice(1)).get('token') || url.searchParams.get('token') || '';
    setToken(token);
    url.searchParams.delete('token');
    url.hash = '';
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (!token) {
      setError('The reset link is missing. Request a new one.');
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetchApi<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setToken('');
      setPassword('');
      setConfirmation('');
      setMessage(response.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to reset the password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-navy-950">Choose a new password</h1>
        <p className="mt-2 text-sm text-slate-600">Use at least 8 characters. The one-time link expires after 30 minutes.</p>
        {message ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p> : null}
        {error ? <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            New password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Confirm password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
            />
          </label>
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-lg bg-navy-900 px-4 py-2.5 font-bold text-white disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Reset password'}
          </button>
        </form>
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-navy-900 hover:underline">
          Return to sign in
        </Link>
      </section>
    </main>
  );
}
