import React from 'react';
import Card from './Card.jsx';

const SummaryStatCard = ({ icon: Icon, label, value }) => (
  <Card className="flex items-center justify-between border-white/5 bg-white p-5 dark:bg-[#0a0a0b]">
    <div>
      <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{value ?? '—'}</p>
    </div>
    {Icon && (
      <span className="rounded-xl bg-red-500/10 p-3 text-red-500">
        <Icon size={20} />
      </span>
    )}
  </Card>
);

export default SummaryStatCard;
