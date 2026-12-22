import { Pencil, Trash2 } from 'lucide-react';
import { getQualityLabel, getTaskLabel } from '../constants/workloads.js';
import { formatCompactTokens, formatNumber } from '../utils/format.js';

export default function WorkloadCard({ workload, catalog, onEdit, onRemove }) {
  const modelMeta = (catalog?.models || []).find(
    (m) => m.provider === workload.provider && m.model === workload.model
  );
  const providerMeta = (catalog?.providers || []).find((p) => p.id === workload.provider);

  const monthlyInput = Number(workload.requestsPerMonth) * Number(workload.inputTokens);
  const monthlyOutput = Number(workload.requestsPerMonth) * Number(workload.outputTokens);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 transition-colors hover:border-slate-700">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              {workload.name || 'Untitled workload'}
            </h3>
            <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
              {providerMeta?.name || workload.provider} · {modelMeta?.displayName || workload.model}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {getTaskLabel(workload.taskType)} · Quality:{' '}
            <span className="text-slate-200">{getQualityLabel(workload.qualityRequirement)}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${workload.name || 'workload'}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${workload.name || 'workload'}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 text-xs sm:grid-cols-4">
        <div>
          <dt className="text-slate-500">Requests / mo</dt>
          <dd className="mt-0.5 font-mono font-medium text-slate-200">
            {formatNumber(workload.requestsPerMonth)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Tokens / req</dt>
          <dd className="mt-0.5 font-mono font-medium text-slate-200">
            {formatNumber(workload.inputTokens)} in / {formatNumber(workload.outputTokens)} out
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Monthly volume</dt>
          <dd className="mt-0.5 font-mono font-medium text-slate-200">
            {formatCompactTokens(monthlyInput)} in · {formatCompactTokens(monthlyOutput)} out
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Prefix / Batch</dt>
          <dd className="mt-0.5 font-mono font-medium text-slate-200">
            {workload.repeatedPrefixShare}% cache · {workload.batchEligibleShare}% batch
          </dd>
        </div>
      </dl>
    </div>
  );
}
