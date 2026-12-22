import { useState } from 'react';
import { AlertTriangle, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { EXAMPLE_PROMPTS } from '../constants/workloads.js';
import { extractApiError, extractWorkloadAI } from '../services/api.js';

export default function AiIntakePanel({
  description,
  onDescriptionChange,
  onExtracted,
  onSwitchToManual,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleExtract = async (e) => {
    e.preventDefault();
    setError(null);

    if (!description || description.trim().length < 15) {
      setError({
        message: 'Please enter at least 15 characters describing your LLM usage.',
        fallbackToManual: false,
      });
      return;
    }

    setLoading(true);
    try {
      const result = await extractWorkloadAI(description.trim());
      onExtracted(result.workload);
    } catch (err) {
      setError(extractApiError(err, 'Unable to extract workload right now.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs leading-relaxed text-slate-300">
        <span className="font-semibold text-emerald-300">AI is used strictly for intake.</span>{' '}
        Describe your workload in plain English and we will extract structured fields for your
        review. Cost calculations always run deterministically in JavaScript.
      </div>

      <form onSubmit={handleExtract} className="space-y-3">
        <div>
          <label
            htmlFor="ai-description"
            className="block text-xs font-medium text-slate-300"
          >
            Describe your LLM workload
          </label>
          <textarea
            id="ai-description"
            rows={5}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Example: We process ~100,000 customer support requests per month on GPT-4o, with ~2,000 input tokens and 500 output tokens each. Around 60% of the prompt is repeated system instructions..."
            maxLength={3000}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>Do not paste API keys or confidential customer data.</span>
            <span className="font-mono">{description.length} / 3000</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500">Try an example:</span>
          {EXAMPLE_PROMPTS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onDescriptionChange(sample);
                setError(null);
              }}
              className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
            >
              Sample {idx + 1}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-medium text-amber-300">{error.message}</p>
                <p className="text-amber-200/85">
                  Your text has been preserved above. You can switch to manual entry anytime without
                  losing your work.
                </p>
                {onSwitchToManual && (
                  <button
                    type="button"
                    onClick={onSwitchToManual}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    Switch to Manual Entry
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onSwitchToManual}
            className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline"
          >
            Prefer entering exact numbers manually?
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting fields…
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                Extract Workload with AI
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
