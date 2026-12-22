import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkHealth } from '../services/api.js';

export default function Footer() {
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
          <Link to="/" className="hover:text-slate-200">
            Home
          </Link>
          <Link to="/optimizer" className="hover:text-slate-200">
            Optimizer
          </Link>
          <a href="/#providers" className="hover:text-slate-200">
            Providers
          </a>
          <a href="/#faq" className="hover:text-slate-200">
            FAQ
          </a>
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
  );
}
