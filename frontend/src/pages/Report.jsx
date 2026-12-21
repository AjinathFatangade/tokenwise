import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileBarChart2 } from 'lucide-react';
import Navbar from '../components/Navbar.jsx';

export default function Report() {
  const { publicId } = useParams();

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Navbar />
      <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
          <FileBarChart2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">
          Shared Savings Report
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          Public report retrieval for ID{' '}
          <span className="font-mono text-slate-200">{publicId}</span> will be wired in Phases 6
          and 9.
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
