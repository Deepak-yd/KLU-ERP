import React from 'react';
import { Building2, Hash, Phone } from 'lucide-react';
import Card from '../ui/Card.jsx';

const StudentHostelView = ({ dossier }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student and click Get to view Student Hostel Details.
      </Card>
    );
  }

  const s = dossier.student;
  const passes = Array.isArray(dossier.hostelPasses) ? dossier.hostelPasses : [];

  return (
    <div className="space-y-4">
      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="border-b border-white/10 pb-3">
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <Building2 size={16} className="text-red-500" aria-hidden="true" />
            <span>View Student Hostel Details</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">{s.name} ({s.institutionalId})</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hostel Block / Hall</p>
            <p className="mt-1 text-base font-black text-white">{s.hostelBlock || 'Day Scholar / Unassigned'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <Hash size={11} /> Room Number
            </p>
            <p className="mt-1 text-base font-black text-white tabular-nums">{s.roomNumber || '—'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <Phone size={11} /> Contact Phone
            </p>
            <p className="mt-1 text-base font-black text-white tabular-nums">{s.phone || 'Not provided'}</p>
          </div>
        </div>
      </Card>

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-3">
        <h4 className="text-xs font-black uppercase tracking-widest text-white">Gate Pass History ({passes.length})</h4>
        {passes.length === 0 ? (
          <p className="text-xs text-slate-400">No hostel out-pass requests recorded for this student.</p>
        ) : (
          <div className="space-y-2.5">
            {passes.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-white">{p.hostelBlock} · Room {p.roomNo}</p>
                  <p className="text-slate-400">{p.reason}</p>
                </div>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-200">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default StudentHostelView;
