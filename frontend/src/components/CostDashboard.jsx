import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  DollarSign,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import SpendCharts from './SpendCharts.jsx';
import PriceAlertCard from './PriceAlertCard.jsx';
import { getQualityLabel, getTaskLabel, STRATEGY_LABELS } from '../constants/workloads.js';
import { formatCompactTokens, formatExactUsd, formatNumber, formatPercent } from '../utils/format.js';

export default function CostDashboard({
  analysis,
  publicId = '',
  isPublicView = false,
  onScrollToLead = null,
}) {
  if (!analysis) return null;

  const { summary, workloads, recommendations, doubleCountingCheck, cta, methodology } = analysis;
  const providersUsed = (workloads || []).map((w) => w.provider);

  const kpis = [
    {
      label: 'Current Monthly Spend',
      value: formatExactUsd(summary.currentMonthlyCost),
      sub: `${formatCompactTokens(summary.totalMonthlyInputTokens)} in · ${formatCompactTokens(summary.totalMonthlyOutputTokens)} out`,
      icon: DollarSign,
      accent: 'text-slate-100',
      border: 'border-slate-800',
    },
    {
      label: 'Optimized Monthly Spend',
      value: formatExactUsd(summary.optimizedMonthlyCost),
      sub: `${summary.workloadCount} workload${summary.workloadCount === 1 ? '' : 's'} analyzed`,
      icon: ShieldCheck,
      accent: 'text-emerald-300',
      border: 'border-emerald-500/30',
    },
    {
      label: 'Monthly Savings',
      value: formatExactUsd(summary.monthlySavings),
      sub: 'Sequential (no double-counting)',
      icon: TrendingDown,
      accent: 'text-emerald-400',
      border: 'border-emerald-500/35',
    },
    {
      label: 'Annual Savings',
      value: formatExactUsd(summary.annualSavings),
      sub: 'Projected 12-month impact',
      icon: Calendar,
      accent: 'text-cyan-300',
      border: 'border-cyan-500/30',
    },
    {
      label: 'Savings Percentage',
      value: formatPercent(summary.savingsPercentage),
      sub: 'Of current baseline bill',
      icon: Layers,
      accent: 'text-indigo-300',
      border: 'border-indigo-500/30',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 5 Core KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border ${kpi.border} bg-slate-900/75 p-4`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </div>
              <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${kpi.accent}`}>
                {kpi.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Conditional CTA Banner driven strictly by real calculated savings */}
      {cta?.type === 'high_savings_consultation' && (
        <div className="rounded-2xl border border-emerald-500/40 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.16),rgba(15,23,42,0.9))] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 text-xs font-medium text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                High-Impact Opportunity (&gt; $1,000 / month)
              </div>
              <h3 className="mt-3 text-lg font-bold text-white">
                Book a Meterline Optimization Consultation
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{cta.message}</p>
            </div>
            {!isPublicView && onScrollToLead && (
              <button
                type="button"
                onClick={onScrollToLead}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                Request Review & Save Report
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {cta?.type === 'already_efficient' && (
        <div className="rounded-2xl border border-cyan-500/35 bg-cyan-500/5 p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
            <div className="w-full">
              <h3 className="text-base font-semibold text-white">
                Already Relatively Efficient
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{cta.message}</p>
              {!isPublicView && (
                <PriceAlertCard publicId={publicId} providers={providersUsed} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <SpendCharts analysis={analysis} />

      {/* Individual vs Sequential Strategy Table */}
      {analysis.strategySeries?.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-white">
              Individual vs. Combined Sequential Scenarios
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Compare what each lever saves alone against the baseline versus what it saves in our
              strict sequential pipeline without double-counting.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Optimization Lever</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Standalone (vs. Baseline)</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Sequential (Actual)</th>
                  <th className="py-2.5 pl-4 text-right font-semibold">Remaining Monthly Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {analysis.strategySeries.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-800/25">
                    <td className="py-2.5 pr-4 font-medium text-slate-200">{row.label}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-cyan-300/85">
                      −{formatExactUsd(row.standaloneSavings)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-400">
                      −{formatExactUsd(row.sequentialSavings)}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono text-slate-100">
                      {formatExactUsd(row.remainingAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Double-Counting Transparency Callout */}
      {doubleCountingCheck && doubleCountingCheck.doubleCountingPrevented > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-white">Double-Counting Prevented</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Simply adding each strategy&apos;s standalone estimate would claim{' '}
                <span className="font-mono text-slate-200">
                  {formatExactUsd(doubleCountingCheck.naiveSumOfStandalone)}/mo
                </span>
                . Our sequential pipeline applies every lever only to remaining eligible spend,
                preventing{' '}
                <span className="font-mono text-cyan-300">
                  {formatExactUsd(doubleCountingCheck.doubleCountingPrevented)}/mo
                </span>{' '}
                of overstated savings.
              </p>
            </div>
          </div>
          <div className="shrink-0 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-right">
            <p className="text-[11px] text-slate-500">True Sequential Savings</p>
            <p className="font-mono text-lg font-bold text-emerald-400">
              {formatExactUsd(doubleCountingCheck.trueSequentialSavings)}/mo
            </p>
          </div>
        </div>
      )}

      {/* Top 3 Recommendations */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold tracking-tight text-white">
            Top Recommendations
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Ranked strictly by true sequential monthly savings, with quality trade-offs and
            operational assumptions.
          </p>
        </div>

        {recommendations?.length ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    #{rec.rank} Priority
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-400">
                    −{formatExactUsd(rec.estimatedMonthlySavings)}/mo
                  </span>
                </div>

                <h3 className="mt-3 text-base font-semibold text-white">{rec.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {rec.description}
                </p>

                <dl className="mt-4 space-y-2.5 border-t border-slate-800 pt-3 text-[11px] leading-relaxed">
                  <div>
                    <dt className="font-semibold text-slate-400">Explanation</dt>
                    <dd className="mt-0.5 text-slate-300">{rec.explanation}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-400">Quality Considerations</dt>
                    <dd className="mt-0.5 text-slate-300">{rec.qualityConsiderations}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-400">Assumptions</dt>
                    <dd className="mt-0.5 text-slate-400">{rec.assumptions}</dd>
                  </div>
                </dl>

                <p className="mt-auto pt-3 font-mono text-[11px] text-cyan-300">
                  Annualized impact: {formatExactUsd(rec.estimatedAnnualSavings)}/yr
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-sm text-slate-400">
            No additional cost-reduction recommendations triggered under your current quality and
            workload constraints.
          </div>
        )}
      </section>

      {/* Workload Breakdown Table */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold tracking-tight text-white">Workload Breakdown</h2>
          <p className="mt-1 text-xs text-slate-400">
            Exact token volumes, verified model swaps, and per-workload savings.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Workload</th>
                <th className="px-4 py-3 font-semibold">Current → Recommended</th>
                <th className="px-4 py-3 font-semibold">Volume / mo</th>
                <th className="px-4 py-3 text-right font-semibold">Current</th>
                <th className="px-4 py-3 text-right font-semibold">Optimized</th>
                <th className="px-4 py-3 text-right font-semibold">Savings</th>
                <th className="px-4 py-3 font-semibold">Applied Levers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {workloads.map((w, idx) => (
                <tr key={w.id || `${w.name}-${idx}`} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3.5 align-top">
                    <p className="font-semibold text-white">{w.name || 'Untitled workload'}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {getTaskLabel(w.taskType)} · {getQualityLabel(w.qualityRequirement)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <p className="text-slate-300">
                      <span className="text-slate-500">{w.providerName}:</span>{' '}
                      {w.currentModelDisplay}
                    </p>
                    <p className="mt-0.5 font-medium text-emerald-300">
                      → {w.recommendedModelDisplay}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 align-top font-mono text-slate-300">
                    <p>{formatNumber(w.requestsPerMonth)} req</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatCompactTokens(w.monthlyInputTokens)} in ·{' '}
                      {formatCompactTokens(w.monthlyOutputTokens)} out
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-right align-top font-mono text-slate-200">
                    {formatExactUsd(w.currentMonthlyCost)}
                  </td>
                  <td className="px-4 py-3.5 text-right align-top font-mono font-semibold text-emerald-300">
                    {formatExactUsd(w.optimizedMonthlyCost)}
                  </td>
                  <td className="px-4 py-3.5 text-right align-top font-mono">
                    <p className="font-semibold text-emerald-400">
                      {formatExactUsd(w.monthlySavings)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatPercent(w.savingsPercentage)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap gap-1">
                      {(w.appliedStrategies || []).length > 0 ? (
                        w.appliedStrategies.map((s) => (
                          <span
                            key={s}
                            className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300"
                          >
                            {STRATEGY_LABELS[s] || s}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-500">None</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Methodology & Disclaimers */}
      {methodology && (
        <section className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-5 text-xs text-slate-400">
          <h3 className="font-semibold text-slate-200">Calculation Methodology & Assumptions</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {(methodology.order || []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul className="mt-3 list-disc space-y-1 border-t border-slate-800 pt-3 pl-5 text-slate-500">
            {(methodology.disclaimers || []).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
