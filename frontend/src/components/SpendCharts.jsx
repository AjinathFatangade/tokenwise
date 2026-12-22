import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatExactUsd } from '../utils/format.js';

function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1.5 font-semibold text-white">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold text-slate-100">
            {formatExactUsd(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function SpendCharts({ analysis }) {
  if (!analysis) return null;

  const compareData = [
    {
      name: 'Current Monthly',
      amount: analysis.summary.currentMonthlyCost,
      fill: '#64748b',
    },
    {
      name: 'Optimized Monthly',
      amount: analysis.summary.optimizedMonthlyCost,
      fill: '#10b981',
    },
  ];

  const strategyData = (analysis.strategySeries || []).map((item) => ({
    name: item.label.replace(' (20%*)', '*'),
    Sequential: item.sequentialSavings,
    Standalone: item.standaloneSavings,
  }));

  const workloadData = (analysis.workloads || []).map((w) => ({
    name:
      (w.name || w.currentModelDisplay).length > 18
        ? `${(w.name || w.currentModelDisplay).slice(0, 16)}…`
        : w.name || w.currentModelDisplay,
    Current: w.currentMonthlyCost,
    Optimized: w.optimizedMonthlyCost,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Chart 1: Current vs Optimized Monthly Spending */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">
            Current vs. Optimized Monthly Spend
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Total monthly bill before and after sequential optimization.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compareData} margin={{ top: 10, right: 12, left: 6, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
              <Bar dataKey="amount" name="Monthly Spend" radius={[8, 8, 0, 0]} maxBarSize={84}>
                {compareData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Savings by Optimization Strategy */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">
            Savings by Optimization Strategy
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Sequenced (no double-counting) vs. standalone individual estimates.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={strategyData} margin={{ top: 10, right: 12, left: 6, bottom: 22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Bar dataKey="Sequential" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Standalone" fill="#38bdf8" fillOpacity={0.55} radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Workload Spending Breakdown */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">Workload Spending Breakdown</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Monthly spend comparison per workload (current vs. optimized).
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workloadData} margin={{ top: 10, right: 16, left: 6, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Current" fill="#64748b" radius={[6, 6, 0, 0]} maxBarSize={48} />
              <Bar dataKey="Optimized" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
