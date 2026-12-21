import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Activity, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { checkHealth } from './services/api.js';

function PhaseOneStatus() {
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    checkHealth()
      .then((data) => {
        if (!active) return;
        setStatus('connected');
        setMessage(data.message || 'TokenWise API is running');
      })
      .catch((error) => {
        if (!active) return;
        setStatus('error');
        setMessage(error.message || 'Could not reach backend API');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <Activity className="h-7 w-7 text-emerald-400" />
          <h1 className="text-2xl font-semibold tracking-tight">
            TokenWise – LLM Cost Optimizer
          </h1>
        </div>

        <p className="text-slate-400 text-sm mb-6">
          Phase 1 initialization complete. Verifying frontend-to-backend connectivity.
        </p>

        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex items-start gap-3">
          {status === 'loading' && (
            <>
              <Loader2 className="h-5 w-5 text-sky-400 animate-spin mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-200">Checking backend API...</p>
                <p className="text-xs text-slate-400 mt-1">Calling GET /api/health</p>
              </div>
            </>
          )}

          {status === 'connected' && (
            <>
              <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-emerald-300">Backend connected</p>
                <p className="text-xs text-slate-400 mt-1">{message}</p>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <AlertCircle className="h-5 w-5 text-rose-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-rose-300">Backend unreachable</p>
                <p className="text-xs text-slate-400 mt-1">{message}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PhaseOneStatus />} />
      <Route path="*" element={<PhaseOneStatus />} />
    </Routes>
  );
}
