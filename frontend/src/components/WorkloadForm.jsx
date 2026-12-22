import { useMemo } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { QUALITY_TIERS, TASK_TYPES } from '../constants/workloads.js';
import { validateWorkloadForm } from '../utils/validation.js';

export default function WorkloadForm({
  value,
  onChange,
  catalog,
  onSubmit,
  onCancel,
  submitLabel = 'Add Workload',
  inferredFields = [],
  showErrors = false,
  isReviewMode = false,
}) {
  const providers = useMemo(() => catalog?.providers || [], [catalog]);
  const availableModels = useMemo(() => {
    const models = catalog?.models || [];
    return models.filter(
      (m) => m.provider === value.provider && m.pricingAvailable !== false
    );
  }, [catalog, value.provider]);

  const errors = useMemo(() => validateWorkloadForm(value), [value]);
  const inferredSet = useMemo(() => new Set(inferredFields), [inferredFields]);

  const handleField = (field, rawVal) => {
    if (field === 'provider') {
      const firstModel =
        (catalog?.models || []).find(
          (m) => m.provider === rawVal && m.pricingAvailable !== false
        )?.model || '';
      onChange({ ...value, provider: rawVal, model: firstModel });
      return;
    }
    onChange({ ...value, [field]: rawVal });
  };

  const renderInferredBadge = (fieldName) => {
    if (!inferredSet.has(fieldName)) return null;
    return (
      <span
        className="ml-2 inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300"
        title="This field was inferred by AI and needs your confirmation"
      >
        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
        Inferred
      </span>
    );
  };

  const selectedModelMeta = availableModels.find((m) => m.model === value.model);

  const inputBase =
    'mt-1.5 w-full rounded-lg border bg-slate-950/90 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70';

  const fieldBorder = (fieldName) => {
    if (showErrors && errors[fieldName]) return 'border-rose-500/70';
    if (inferredSet.has(fieldName)) return 'border-amber-500/50';
    return 'border-slate-700/90';
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-5"
      noValidate
    >
      {isReviewMode && inferredFields.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-amber-300">Please review AI-inferred fields</p>
            <p className="mt-0.5 text-amber-200/90">
              Highlighted fields were inferred or defaulted because they were not stated explicitly.
              Verify or edit every value before confirming.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="wl-name" className="block text-xs font-medium text-slate-300">
            Workload Name
            {renderInferredBadge('name')}
          </label>
          <input
            id="wl-name"
            type="text"
            value={value.name || ''}
            onChange={(e) => handleField('name', e.target.value)}
            placeholder="e.g., Customer Support Chatbot"
            className={`${inputBase} ${fieldBorder('name')}`}
            maxLength={120}
          />
        </div>

        <div>
          <label htmlFor="wl-provider" className="block text-xs font-medium text-slate-300">
            Provider *
            {renderInferredBadge('provider')}
          </label>
          <select
            id="wl-provider"
            value={value.provider}
            onChange={(e) => handleField('provider', e.target.value)}
            className={`${inputBase} ${fieldBorder('provider')}`}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {showErrors && errors.provider && (
            <p className="mt-1 text-xs text-rose-400">{errors.provider}</p>
          )}
        </div>

        <div>
          <label htmlFor="wl-model" className="block text-xs font-medium text-slate-300">
            Current Model *
            {renderInferredBadge('model')}
          </label>
          <select
            id="wl-model"
            value={value.model}
            onChange={(e) => handleField('model', e.target.value)}
            className={`${inputBase} ${fieldBorder('model')}`}
          >
            {availableModels.map((m) => (
              <option key={m.model} value={m.model}>
                {m.displayName} (${m.inputPricePerMillion}/${m.outputPricePerMillion} per 1M)
              </option>
            ))}
          </select>
          {selectedModelMeta && (
            <p className="mt-1 text-[11px] text-slate-400">
              Tier: <span className="capitalize text-slate-300">{selectedModelMeta.tier}</span> ·
              Cache: {selectedModelMeta.supportsCaching ? 'Yes' : 'No'} · Batch:{' '}
              {selectedModelMeta.supportsBatch ? 'Yes' : 'No'}
            </p>
          )}
          {showErrors && errors.model && (
            <p className="mt-1 text-xs text-rose-400">{errors.model}</p>
          )}
        </div>

        <div>
          <label htmlFor="wl-requests" className="block text-xs font-medium text-slate-300">
            Requests per Month *
            {renderInferredBadge('requestsPerMonth')}
          </label>
          <input
            id="wl-requests"
            type="number"
            min="1"
            step="1"
            value={value.requestsPerMonth}
            onChange={(e) => handleField('requestsPerMonth', e.target.value)}
            className={`${inputBase} font-mono ${fieldBorder('requestsPerMonth')}`}
          />
          {showErrors && errors.requestsPerMonth && (
            <p className="mt-1 text-xs text-rose-400">{errors.requestsPerMonth}</p>
          )}
        </div>

        <div>
          <label htmlFor="wl-task" className="block text-xs font-medium text-slate-300">
            Task Type *
            {renderInferredBadge('taskType')}
          </label>
          <select
            id="wl-task"
            value={value.taskType}
            onChange={(e) => handleField('taskType', e.target.value)}
            className={`${inputBase} ${fieldBorder('taskType')}`}
          >
            {TASK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {showErrors && errors.taskType && (
            <p className="mt-1 text-xs text-rose-400">{errors.taskType}</p>
          )}
        </div>

        <div>
          <label htmlFor="wl-input-tokens" className="block text-xs font-medium text-slate-300">
            Avg. Input Tokens / Request *
            {renderInferredBadge('inputTokens')}
          </label>
          <input
            id="wl-input-tokens"
            type="number"
            min="0"
            step="1"
            value={value.inputTokens}
            onChange={(e) => handleField('inputTokens', e.target.value)}
            className={`${inputBase} font-mono ${fieldBorder('inputTokens')}`}
          />
          {showErrors && errors.inputTokens && (
            <p className="mt-1 text-xs text-rose-400">{errors.inputTokens}</p>
          )}
        </div>

        <div>
          <label htmlFor="wl-output-tokens" className="block text-xs font-medium text-slate-300">
            Avg. Output Tokens / Request *
            {renderInferredBadge('outputTokens')}
          </label>
          <input
            id="wl-output-tokens"
            type="number"
            min="0"
            step="1"
            value={value.outputTokens}
            onChange={(e) => handleField('outputTokens', e.target.value)}
            className={`${inputBase} font-mono ${fieldBorder('outputTokens')}`}
          />
          {showErrors && errors.outputTokens && (
            <p className="mt-1 text-xs text-rose-400">{errors.outputTokens}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <span className="block text-xs font-medium text-slate-300">
            Quality Requirement *
            {renderInferredBadge('qualityRequirement')}
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QUALITY_TIERS.map((tier) => {
              const selected = value.qualityRequirement === tier.value;
              return (
                <button
                  key={tier.value}
                  type="button"
                  onClick={() => handleField('qualityRequirement', tier.value)}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    selected
                      ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="block text-xs font-semibold">{tier.label}</span>
                  <span className="mt-0.5 block text-[10px] text-slate-400">
                    {tier.description}
                  </span>
                </button>
              );
            })}
          </div>
          {showErrors && errors.qualityRequirement && (
            <p className="mt-1 text-xs text-rose-400">{errors.qualityRequirement}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="wl-prefix" className="text-xs font-medium text-slate-300">
              Repeated-Prefix Share (%)
              {renderInferredBadge('repeatedPrefixShare')}
            </label>
            <span className="font-mono text-xs text-emerald-400">
              {Number(value.repeatedPrefixShare) || 0}%
            </span>
          </div>
          <input
            id="wl-prefix"
            type="range"
            min="0"
            max="100"
            step="5"
            value={value.repeatedPrefixShare}
            onChange={(e) => handleField('repeatedPrefixShare', Number(e.target.value))}
            className="mt-2 w-full accent-emerald-500"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            % of input tokens shared across calls (system prompts, tool defs, RAG templates).
          </p>
          {showErrors && errors.repeatedPrefixShare && (
            <p className="mt-1 text-xs text-rose-400">{errors.repeatedPrefixShare}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="wl-batch" className="text-xs font-medium text-slate-300">
              Batch-Eligible Share (%)
              {renderInferredBadge('batchEligibleShare')}
            </label>
            <span className="font-mono text-xs text-cyan-400">
              {Number(value.batchEligibleShare) || 0}%
            </span>
          </div>
          <input
            id="wl-batch"
            type="range"
            min="0"
            max="100"
            step="5"
            value={value.batchEligibleShare}
            onChange={(e) => handleField('batchEligibleShare', Number(e.target.value))}
            className="mt-2 w-full accent-cyan-400"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            % of requests that can tolerate asynchronous turnaround (up to 24h).
          </p>
          {showErrors && errors.batchEligibleShare && (
            <p className="mt-1 text-xs text-rose-400">{errors.batchEligibleShare}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
