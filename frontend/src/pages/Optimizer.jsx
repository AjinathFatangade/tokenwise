import { Link } from 'react-router-dom';
import { ArrowLeft, Wrench } from 'lucide-react';
import Navbar from '../components/Navbar.jsx';

export default function Optimizer() {
  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Navbar />
      <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Wrench className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">
          Workload Optimizer
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          The interactive multi-workload input form and validation flow will be implemented in
          Phase 3.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to landing page
        </Link>
      </main>
    </div>
  );
}
