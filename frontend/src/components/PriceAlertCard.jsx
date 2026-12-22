import { useState } from 'react';
import { Bell, CheckCircle2, Loader2 } from 'lucide-react';
import { extractApiError, submitPriceAlertAPI } from '../services/api.js';
import { isValidEmail } from '../utils/validation.js';

export default function PriceAlertCard({ publicId = '', providers = [] }) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!isValidEmail(email)) {
      setFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPriceAlertAPI({
        email: email.trim(),
        publicId: publicId || '',
        providers: Array.from(new Set(providers)).slice(0, 6),
      });
      setFeedback({ type: 'success', message: result.message });
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-2.5" noValidate>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label htmlFor="price-alert-email" className="sr-only">
          Email for pricing alerts
        </label>
        <input
          id="price-alert-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/70"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Bell className="h-4 w-4" aria-hidden="true" />
          )}
          Notify me on price drops
        </button>
      </div>

      {feedback && (
        <p
          className={`flex items-center gap-1.5 text-xs ${
            feedback.type === 'success' ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
          <span>{feedback.message}</span>
        </p>
      )}
    </form>
  );
}
