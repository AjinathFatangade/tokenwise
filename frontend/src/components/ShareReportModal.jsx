import { useState } from 'react';
import { Check, Copy, ExternalLink, Lock, X } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ShareReportModal({ isOpen, onClose, publicId, shareUrl }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !publicId) return null;

  const fullUrl =
    shareUrl || `${window.location.origin}/report/${encodeURIComponent(publicId)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="share-modal-title" className="text-lg font-semibold text-white">
              Share Public Report
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Anyone with this link can view the cost analysis without logging in.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 p-2">
          <input
            type="text"
            readOnly
            value={fullUrl}
            aria-label="Public share link"
            className="w-full bg-transparent px-2 font-mono text-xs text-slate-200 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-[11px] text-slate-400">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>
            Privacy verified: Email addresses, company names, roles, and internal database IDs are
            never included in public reports.
          </span>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Done
          </button>
          <Link
            to={`/report/${encodeURIComponent(publicId)}`}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-white"
          >
            Open Report
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
