import { useState } from 'react';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { SPEND_BANDS } from '../constants/workloads.js';
import { extractApiError, submitLeadAPI } from '../services/api.js';
import { isValidEmail } from '../utils/validation.js';

export default function LeadCaptureCard({ publicId, onEnsureSaved, disabledMessage }) {
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [spendBand, setSpendBand] = useState('');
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
      let targetPublicId = publicId;
      if (!targetPublicId && onEnsureSaved) {
        const saved = await onEnsureSaved();
        targetPublicId = saved?.report?.publicId;
      }
      if (!targetPublicId) {
        setFeedback({
          type: 'error',
          message: 'Please save the report first (requires database configuration).',
        });
        return;
      }

      const result = await submitLeadAPI({
        publicId: targetPublicId,
        email: email.trim(),
        companyName: companyName.trim(),
        role: role.trim(),
        spendBand,
      });

      setFeedback({
        type: 'success',
        message: result.message,
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      setFeedback({ type: 'error', message: apiErr.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-base font-semibold text-white">Save & Email This Report</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Receive a summary and private-safe share link in your inbox. Your email address and
            company details are never displayed on public report URLs.
          </p>
        </div>
      </div>

      {disabledMessage && (
        <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {disabledMessage}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5 grid gap-3 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="block text-xs font-medium text-slate-300">
            Work Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          />
        </div>

        <div>
          <label htmlFor="lead-company" className="block text-xs font-medium text-slate-300">
            Company (optional)
          </label>
          <input
            id="lead-company"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Corp"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          />
        </div>

        <div>
          <label htmlFor="lead-role" className="block text-xs font-medium text-slate-300">
            Role (optional)
          </label>
          <input
            id="lead-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Engineering Lead"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="lead-spend" className="block text-xs font-medium text-slate-300">
            Monthly LLM Spend Band (optional)
          </label>
          <select
            id="lead-spend"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          >
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((band) => (
              <option key={band.value} value={band.value}>
                {band.label}
              </option>
            ))}
          </select>
        </div>

        {feedback && (
          <div
            className={`sm:col-span-2 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="sm:col-span-2 flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending…
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Email My Report
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
