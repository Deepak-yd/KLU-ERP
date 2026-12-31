import React from 'react';
import { Lock } from 'lucide-react';

const PageHeader = ({ title, accent, subtitle, showSubtitle = false, viewOnly = false, actions = null }) => (
  <header className="flex flex-wrap items-end justify-between gap-4">
    <div className="space-y-1.5 min-w-0">
      <h1 className="text-3xl font-black uppercase italic tracking-tight text-slate-900 dark:text-white">
        {title} {accent && <span className="text-red-600">{accent}</span>}
      </h1>
      {showSubtitle && subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      {viewOnly && (
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      )}
      {actions}
    </div>
  </header>
);

export default PageHeader;
