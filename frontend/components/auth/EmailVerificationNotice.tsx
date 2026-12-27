'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchApi } from '../../lib/api';

export function EmailVerificationNotice() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  if (!user || user.emailVerified !== false) return null;

  const resend = async () => {
    setSending(true);
    setMessage('');
    setError('');
    try {
      const response = await fetchApi<{ message: string }>('/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: user.email }),
      });
      setMessage(response.message);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Unable to send verification email.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <p>
          Verify <strong>{user.email}</strong> to confirm your account email.
          {message ? <span className="ml-2">{message}</span> : null}
          {error ? <span className="ml-2 text-rose-700">{error}</span> : null}
        </p>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={sending}
          className="font-bold underline underline-offset-2 disabled:opacity-60"
        >
          {sending ? 'Sending...' : 'Resend verification email'}
        </button>
      </div>
    </aside>
  );
}
