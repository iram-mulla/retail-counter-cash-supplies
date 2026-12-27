'use client';

import React, { useState } from 'react';
import { fetchApi } from '../../lib/api';
import { trackEvent } from '../../lib/analytics';

export function FeedbackForm() {
  const [form, setForm] = useState({ name: '', email: '', companyName: '', rating: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setError('');
    try {
      await fetchApi('/feedback', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          email: form.email || undefined,
          companyName: form.companyName || undefined,
          rating: form.rating ? Number(form.rating) : undefined,
          message: form.message,
          page: typeof window !== 'undefined' ? window.location.pathname : undefined,
        }),
      });
      setStatus('success');
      trackEvent('feedback_submit', { page: typeof window !== 'undefined' ? window.location.pathname : '/enquiry' });
      setForm({ name: '', email: '', companyName: '', rating: '', message: '' });
    } catch (err: any) {
      setError(err?.message || 'Could not submit feedback.');
      setStatus('error');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">Share Feedback</h3>
      <p className="text-xs text-slate-500 mt-1">Help us improve the catalogue and enquiry experience. No account required.</p>
      {status === 'success' && <div className="mt-4 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">Thank you. Your feedback was recorded.</div>}
      {status === 'error' && <div className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">{error}</div>}
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="feedback-name" className="sr-only">Your name</label>
            <input id="feedback-name" name="name" value={form.name} onChange={onChange} required maxLength={100} placeholder="Your name *" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="feedback-email" className="sr-only">Email (optional)</label>
            <input id="feedback-email" name="email" value={form.email} onChange={onChange} type="email" maxLength={254} placeholder="Email (optional)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="feedback-company" className="sr-only">Company (optional)</label>
            <input id="feedback-company" name="companyName" value={form.companyName} onChange={onChange} maxLength={150} placeholder="Company (optional)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label htmlFor="feedback-rating" className="sr-only">Rating (optional)</label>
            <select id="feedback-rating" name="rating" value={form.rating} onChange={onChange} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="">Rating (optional)</option>
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Good</option>
              <option value="3">3 - Average</option>
              <option value="2">2 - Needs improvement</option>
              <option value="1">1 - Poor</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="feedback-message" className="sr-only">Your feedback</label>
          <textarea id="feedback-message" name="message" value={form.message} onChange={onChange} required minLength={10} maxLength={2000} rows={4} placeholder="Your feedback *" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <button type="submit" disabled={status === 'submitting'} className="px-4 py-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg">
          {status === 'submitting' ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </form>
    </div>
  );
}
