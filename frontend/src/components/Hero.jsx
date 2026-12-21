import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';

const PREVIEW_LEVERS = [
  { label: 'Model downgrade (quality-matched)', share: 42, color: 'bg-emerald-400' },
  { label: 'Prompt caching (repeated prefix)', share: 24, color: 'bg-cyan-400' },
  { label: 'Batch API (async workloads)', share: 19, color: 'bg-indigo-400' },
  { label: 'Intelligent traffic routing', share: 15, color: 'bg-amber-400' },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-slate-800/70">
      {/* Subtle background glow & grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_58%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column: Copy & CTAs */}
          <div className="animate-fade-in-up lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Deterministic LLM Cost Optimization
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Stop Overpaying for{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                AI APIs.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Analyze your LLM workloads, discover cheaper alternatives, and reduce your AI
              infrastructure costs. Describe your usage in plain English or enter exact token
              volumes—every dollar is calculated deterministically.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/optimizer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/15 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16]"
              >
                Start Optimizing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                See how it works
              </a>
            </div>

            <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-slate-400 sm:text-sm">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                No double-counting
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Keys stay server-side
              </li>
              <li className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                6+ LLM providers
              </li>
            </ul>
          </div>

          {/* Right column: Dashboard-style preview */}
          <div className="animate-fade-in-up-delay lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span className="text-sm font-semibold text-slate-100">
                    Optimization Breakdown
                  </span>
                </div>
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-300">
                  Illustrative Preview
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3.5">
                  <p className="text-xs text-slate-400">Baseline spend</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
                    100%
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Current stack</p>
                </div>
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                  <p className="text-xs text-emerald-300/90">Sequenced levers</p>
                  <p className="mt-1 flex items-center gap-1 font-mono text-2xl font-semibold tabular-nums text-emerald-300">
                    <TrendingDown className="h-5 w-5" aria-hidden="true" />5 steps
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-200/70">Ordered pipeline</p>
                </div>
              </div>

              <div className="mt-5 space-y-3.5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Example Savings Mix (Illustrative)
                </p>
                {PREVIEW_LEVERS.map((lever) => (
                  <div key={lever.label}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-300">{lever.label}</span>
                      <span className="font-mono tabular-nums text-slate-400">{lever.share}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${lever.color}`}
                        style={{ width: `${lever.share}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
                Visual layout preview only. Real calculations use verified provider pricing and your
                confirmed workload inputs.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
