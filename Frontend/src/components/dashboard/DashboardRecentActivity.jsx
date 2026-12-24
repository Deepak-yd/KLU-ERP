import React from 'react';
import { BookOpen, Building2, Clock, Wrench } from 'lucide-react';
import Card from '../ui/Card.jsx';

const TYPE_META = {
  MATERIAL: { icon: BookOpen, tone: 'bg-sky-500/15 text-sky-400' },
  HOSTEL: { icon: Building2, tone: 'bg-amber-500/15 text-amber-400' },
  TICKET: { icon: Wrench, tone: 'bg-red-500/15 text-red-400' },
};

const formatStamp = (value) => {
  if (!value) return 'Recent';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

const DashboardRecentActivity = ({ items = [], loading }) => (
  <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div>
        <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
          <Clock size={16} className="text-red-500" aria-hidden="true" />
          Recent Campus Activity
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">Latest uploads, hostel gate passes, and maintenance updates.</p>
      </div>
    </div>

    {loading ? (
      <div className="space-y-3">
        <div className="h-14 animate-pulse rounded-xl bg-white/5" />
        <div className="h-14 animate-pulse rounded-xl bg-white/5" />
      </div>
    ) : items.length === 0 ? (
      <p className="text-xs text-slate-400 py-4">No recent materials, gate passes, or maintenance tickets found.</p>
    ) : (
      <div className="space-y-3">
        {items.map((item, idx) => {
          const meta = TYPE_META[item.type] || TYPE_META.MATERIAL;
          const Icon = meta.icon;
          return (
            <div
              key={`${item.type}-${idx}-${item.title}`}
              className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                  <Icon size={16} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400 truncate">{item.detail || item.type}</p>
                  <p className="mt-1 text-[10px] text-slate-500 tabular-nums">{formatStamp(item.timestamp)}</p>
                </div>
              </div>
              <span className="flex-shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-300">
                {item.status}
              </span>
            </div>
          );
        })}
      </div>
    )}
  </Card>
);

export default DashboardRecentActivity;
