import React from 'react';
import { Lock } from 'lucide-react';

const OnboardingLockedBanner = ({ verified }) => {
  if (!verified) return null;

  const chips = [
    { label: 'University Register ID', value: verified.universityId, mono: true },
    { label: 'Department', value: verified.department || '—' },
    { label: 'Admission Year', value: verified.admissionYear || '—' },
    { label: 'Role & Package', value: `${verified.role || 'STUDENT'} · ${verified.packageName || 'Student Package'}` },
  ];

  return (
    <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-sky-300">
          <Lock size={14} aria-hidden="true" />
          <span>Locked Institutional Assignment</span>
        </div>
        {verified.receiptNo && (
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
            {verified.admissionType || 'ADMISSION'} · Receipt {verified.receiptNo}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {chips.map((c) => (
          <div key={c.label} className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5">
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{c.label}</p>
            <p className={`mt-0.5 text-xs font-bold text-white truncate ${c.mono ? 'font-mono text-red-400' : ''}`}>
              {c.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OnboardingLockedBanner;
