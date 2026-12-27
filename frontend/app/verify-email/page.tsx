'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmailPage() {
  const { refreshUser } = useAuth();
  const [token, setToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const rawToken = new URLSearchParams(url.hash.slice(1)).get('token') || url.searchParams.get('token') || '';
    setToken(rawToken);
    url.searchParams.delete('token');
    url.hash = '';
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  }, []);

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This verification link is missing or invalid. Request a new verification email.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetchApi<{ message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setMessage(response.message);
      setToken('');
      await refreshUser();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to verify this email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-navy-950">Email verification</h1>
        {message ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p> : null}
        {error ? <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}
        {!message ? (
          <form onSubmit={verify} className="mt-5">
            <button
              type="submit"
              disabled={loading || !token}
              className="w-full rounded-lg bg-navy-900 px-4 py-2.5 font-bold text-white disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify email address'}
            </button>
          </form>
        ) : null}
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-navy-900 hover:underline">
          Continue to sign in
        </Link>
      </section>
    </main>
  );
}
