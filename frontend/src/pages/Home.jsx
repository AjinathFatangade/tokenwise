import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Lock,
  MessageSquareText,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import Hero from '../components/Hero.jsx';
import { checkHealth } from '../services/api.js';

const STEPS = [
  {
    number: '01',
    icon: MessageSquareText,
    title: 'Describe or enter your workloads',
    description:
      'Paste a plain-English summary of your LLM traffic or enter each workload manually—requests, input/output tokens, task type, and quality needs.',
  },
  {
    number: '02',
    icon: FileSpreadsheet,
    title: 'Review and confirm every field',
    description:
      'When AI intake extracts structured fields, inferred values are flagged clearly. Nothing is calculated until you verify and confirm your inputs.',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'Get a deterministic cost breakdown',
    description:
      'Compare quality-matched model tiers and see sequenced savings from downgrades, prompt caching, batch pricing, and routing—with zero double-counting.',
  },
];

const BENEFITS = [
  {
    icon: Scale,
    title: 'Deterministic calculations only',
    description:
      'AI is used solely to parse plain-English descriptions into validated JSON. Every cost formula runs in plain, unit-tested JavaScript.',
  },
  {
    icon: Layers,
    title: 'Zero double-counting',
    description:
      'Optimization levers run in one strict sequence so each discount applies strictly to the remaining eligible spend.',
  },
  {
    icon: ShieldCheck,
    title: 'Quality-safe recommendations',
    description:
      'Models are filtered by task type and your stated quality requirement. You never get a cheaper option that fails the job.',
  },
  {
    icon: Zap,
    title: 'Multi-lever optimization',
    description:
      'Go beyond model swaps—combine prompt caching, batch API eligibility, intelligent routing, and committed-capacity estimates.',
  },
  {
    icon: Share2,
    title: 'Shareable public reports',
    description:
      'Save snapshots behind a clean public link for your team while keeping email addresses and company details strictly private.',
  },
  {
    icon: Lock,
    title: 'Honest when you are optimized',
    description:
      'If your potential savings are under $50/month or your stack is already lean, TokenWise tells you plainly instead of inventing savings.',
  },
];

const PROVIDERS = [
  {
    name: 'OpenAI',
    tiers: 'Flagship, mid-tier & small',
    note: 'Direct API, prompt caching & batch support',
  },
  {
    name: 'Anthropic',
    tiers: 'Flagship, mid-tier & small',
    note: 'Prompt caching & batch API support',
  },
  {
    name: 'Google Gemini',
    tiers: 'Flagship, mid-tier & small',
    note: 'Context caching & batch tiers',
  },
  {
    name: 'Mistral',
    tiers: 'Flagship, mid-tier & small',
    note: 'Balanced cost-to-performance options',
  },
  {
    name: 'DeepSeek',
    tiers: 'Flagship, mid-tier & small',
    note: 'High-efficiency reasoning & chat models',
  },
  {
    name: 'Groq / Together AI',
    tiers: 'Hosted open-weight tiers',
    note: 'Fast inference for open-weight models',
  },
];

// Hypothetical illustrative sequence (strictly sequential, no double-counting)
const ILLUSTRATIVE_STEPS = [
  {
    step: 'Baseline',
    label: 'Illustrative monthly bill',
    delta: '—',
    remaining: '$1,000.00',
    width: '100%',
    barClass: 'bg-slate-500',
  },
  {
    step: 'Step 1',
    label: 'Quality-matched model downgrade (−30%)',
    delta: '−$300.00',
    remaining: '$700.00',
    width: '70%',
    barClass: 'bg-emerald-400',
  },
  {
    step: 'Step 2',
    label: 'Prompt caching on remaining spend (−15%)',
    delta: '−$105.00',
    remaining: '$595.00',
    width: '59.5%',
    barClass: 'bg-cyan-400',
  },
  {
    step: 'Step 3',
    label: 'Batch API on eligible subset (−10%)',
    delta: '−$59.50',
    remaining: '$535.50',
    width: '53.55%',
    barClass: 'bg-indigo-400',
  },
  {
    step: 'Step 4',
    label: 'Intelligent traffic routing (−10%)',
    delta: '−$53.55',
    remaining: '$481.95',
    width: '48.2%',
    barClass: 'bg-amber-400',
  },
  {
    step: 'Step 5',
    label: 'Committed capacity assumption* (−20%)',
    delta: '−$96.39',
    remaining: '$385.56',
    width: '38.56%',
    barClass: 'bg-teal-300',
  },
];

const FAQS = [
  {
    question: 'Does the AI calculate my cost savings?',
    answer:
      'No. When you use plain-English intake, the LLM only extracts structured workload fields (such as request volume, tokens, and task type) which are validated against a strict Zod schema. All cost and savings calculations run deterministically in JavaScript.',
  },
  {
    question: 'How does TokenWise avoid double-counting savings?',
    answer:
      'Every optimization lever runs in a fixed sequence: (1) eligible model downgrade, (2) prompt caching, (3) batch pricing, (4) intelligent routing, and (5) an optional committed-capacity estimate. Each step only applies to the remaining eligible spend.',
  },
  {
    question: 'Where do model prices come from?',
    answer:
      'All model pricing lives in a centralized backend catalogue linked to official provider pricing pages with a last-verified date. If a price cannot be verified, that model is marked unavailable and excluded from savings calculations.',
  },
  {
    question: 'Are the example numbers on this page real customer savings?',
    answer:
      'No. Every example figure on the landing page is strictly illustrative to demonstrate how sequential optimization works without double-counting. Real reports use your confirmed inputs and verified provider pricing.',
  },
  {
    question: 'What happens to my email address when I save a report?',
    answer:
      'Lead capture only appears after your results are visible. If you opt in to receive your report link, your email and company details are stored separately and never exposed on public report URLs.',
  },
  {
    question: 'Can I use TokenWise without describing my workload to an AI?',
    answer:
      'Yes. Full manual workload entry is always available—and if the AI intake endpoint is unavailable or hits its daily spending cap, TokenWise preserves your text and falls back gracefully to manual entry.',
  },
];

export default function Home() {
  const [openFaq, setOpenFaq] = useState(0);
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    checkHealth()
      .then(() => {
        if (active) setApiStatus('online');
      })
      .catch(() => {
        if (active) setApiStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Navbar />

      <main>
        <Hero />

        {/* How It Works */}
        <section id="how-it-works" className="scroll-mt-20 border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
                How it works
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                From raw usage to an actionable plan in three steps
              </h2>
              <p className="mt-3 text-base text-slate-400">
                Designed for developers and engineering leads who want auditable numbers—not black-box
                estimates.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="group relative rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition-colors hover:border-slate-700"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section id="benefits" className="scroll-mt-20 border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
                Why TokenWise
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for accuracy you can defend in a budget review
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-800/90 bg-slate-900/40 p-6 transition-colors hover:border-slate-700/90"
                  >
                    <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                    <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Supported Providers */}
        <section id="providers" className="scroll-mt-20 border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
                  Supported providers
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Compare across six+ AI providers
                </h2>
                <p className="mt-3 text-base text-slate-400">
                  Each provider includes flagship, mid-tier, and smallest verified model options so
                  you can compare apples to apples.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 self-start rounded-full border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-300">
                <Cpu className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                3 tiers per provider
              </div>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDERS.map((provider) => (
                <div
                  key={provider.name}
                  className="flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-5"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950 font-mono text-xs font-semibold text-emerald-400">
                    {provider.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{provider.name}</h3>
                    <p className="mt-0.5 text-xs font-medium text-emerald-300/90">
                      {provider.tiers}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{provider.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Illustrative Example Savings */}
        <section id="example-savings" className="scroll-mt-20 border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900/90 to-slate-950 p-6 sm:p-10">
              <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-start md:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Illustrative Example — Not Real Customer Results
                  </div>
                  <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    How sequenced optimization compounds without double-counting
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    Hypothetical walkthrough starting from an illustrative{' '}
                    <span className="font-mono text-slate-200">$1,000.00/mo</span> API bill. Each
                    step reduces only the remaining spend from the previous step.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Illustrative saved
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
                      $614.44
                    </p>
                    <p className="text-[11px] text-slate-500">per month (61.4%)</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Remaining bill
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                      $385.56
                    </p>
                    <p className="text-[11px] text-slate-500">per month</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {ILLUSTRATIVE_STEPS.map((row) => (
                  <div
                    key={row.step}
                    className="grid items-center gap-2 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="flex items-center gap-2.5 sm:col-span-5">
                      <span className="w-16 shrink-0 font-mono text-xs text-slate-500">
                        {row.step}
                      </span>
                      <span className="text-sm text-slate-200">{row.label}</span>
                    </div>

                    <div className="sm:col-span-4">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: row.width }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-mono text-xs tabular-nums sm:col-span-3 sm:justify-end sm:gap-4">
                      <span className="text-emerald-400">{row.delta}</span>
                      <span className="w-20 text-right font-semibold text-slate-100">
                        {row.remaining}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-xs leading-relaxed text-slate-500">
                *Committed-capacity discount (20%) is a flat Meterline assignment assumption and not
                an independently verified live commercial offer. Actual recommendations vary by
                verified model pricing, cache eligibility, batch share, and quality constraints.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-b border-slate-800/70 py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
                FAQ
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Common questions
              </h2>
            </div>

            <div className="mt-10 divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/40">
              {FAQS.map((faq, index) => {
                const isOpen = openFaq === index;
                const panelId = `faq-panel-${index}`;
                const buttonId = `faq-button-${index}`;
                return (
                  <div key={faq.question}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(isOpen ? -1 : index)}
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 sm:text-base"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-emerald-400' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="px-6 pb-5 text-sm leading-relaxed text-slate-400"
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="rounded-3xl border border-emerald-500/25 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.14),rgba(15,23,42,0.85))] px-6 py-12 sm:px-12 sm:py-16">
              <GitBranch className="mx-auto h-7 w-7 text-emerald-400" aria-hidden="true" />
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to audit your LLM spend?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-slate-300">
                Start with your current token volumes and uncover where your API budget is really
                going.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/optimizer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  Start Optimizing
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                No account required to analyze workloads
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-semibold text-slate-200">
              TokenWise – LLM Cost Optimizer
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Deterministic calculations. Illustrative landing figures are not customer results.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-200">
              How it works
            </a>
            <a href="#providers" className="hover:text-slate-200">
              Providers
            </a>
            <a href="#faq" className="hover:text-slate-200">
              FAQ
            </a>
            <Link to="/optimizer" className="hover:text-slate-200">
              Optimizer
            </Link>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-[11px]"
              title="Live backend API health check"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === 'online'
                    ? 'bg-emerald-400'
                    : apiStatus === 'offline'
                    ? 'bg-rose-400'
                    : 'bg-slate-500'
                }`}
                aria-hidden="true"
              />
              {apiStatus === 'online'
                ? 'API online'
                : apiStatus === 'offline'
                ? 'API offline'
                : 'API checking'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
