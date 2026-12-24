import React from 'react';
import { Sparkles } from 'lucide-react';
import Card from '../ui/Card.jsx';

const DashboardInsightsPanel = ({ insights = [], loading }) => (
  <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
          <Sparkles size={16} className="text-red-500" aria-hidden="true" />
          Live Observations
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">Generated directly from stored ERP records.</p>
      </div>
    </div>

    {loading ? (
      <div className="space-y-3">
        <div className="h-14 animate-pulse rounded-xl bg-white/5" />
        <div className="h-14 animate-pulse rounded-xl bg-white/5" />
      </div>
    ) : insights.length > 0 ? (
      <div className="space-y-3">
        {insights.map((text, idx) => (
          <div
            key={`${idx}-${text}`}
            className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5"
          >
            <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-red-500/15 text-[10px] font-black text-red-400 tabular-nums">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <p className="text-xs leading-relaxed text-slate-300">{text}</p>
          </div>
        ))}
      </div>
    ) : (
      <p className="text-xs text-slate-400 py-4">Observations will appear as records are created.</p>
    )}
  </Card>
);

export default DashboardInsightsPanel;
