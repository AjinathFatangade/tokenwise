import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  Check,
  Copy,
  Loader2,
  Lock,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import CostDashboard from '../components/CostDashboard.jsx';
import { extractApiError, fetchPublicReport } from '../services/api.js';
import { formatDate } from '../utils/format.js';

export default function Report() {
  const { publicId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchPublicReport(publicId)
      .then((data) => {
        if (!active) return;
        setReport(data);
        document.title = `${data.title || 'Shared Report'} — TokenWise`;
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err, 'This report could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [publicId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            Loading shared savings report…
          </div>
        ) : error ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-2xl font-bold text-white">Report Unavailable</h1>
            <p className="mt-2 text-sm text-slate-400">{error.message}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/optimizer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <Calculator className="h-4 w-4" />
                Run New Analysis
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-medium text-emerald-300">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Public Shareable Snapshot — No PII Exposed
                </div>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
                  {report.title}
                </h1>
                <p className="mt-1 text-xs text-slate-400">
                  Generated {formatDate(report.createdAt)} · Public ID:{' '}
                  <span className="font-mono text-slate-300">{report.publicId}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Link Copied' : 'Copy Link'}
                </button>
                <Link
                  to="/optimizer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Analyze Your Own Workloads
                </Link>
              </div>
            </div>

            <CostDashboard analysis={report} publicId={report.publicId} isPublicView />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
