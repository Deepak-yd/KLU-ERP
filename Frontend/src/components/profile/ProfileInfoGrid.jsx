import React from 'react';
import { Lock } from 'lucide-react';
import Card from '../ui/Card.jsx';

const ProfileInfoGrid = ({
  panelId,
  tabId,
  title,
  subtitle,
  rows = [],
  actions = null,
}) => (
  <div role="tabpanel" id={panelId} aria-labelledby={tabId}>
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
            <Lock size={11} aria-hidden="true" /> Read-Only Record
          </span>
          {actions}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {rows.map(({ icon: Icon, label, value, mono = false }) => (
          <div
            key={label}
            className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4"
          >
            <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
              <Icon size={15} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
              <p className={`mt-1 text-sm font-semibold text-white break-words ${mono ? 'font-mono tabular-nums' : ''}`}>
                {value != null && value !== '' ? value : 'Not provided'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  </div>
);

export default ProfileInfoGrid;
