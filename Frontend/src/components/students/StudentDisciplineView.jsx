import React from 'react';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';

const StudentDisciplineView = ({ dossier }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student to view Discipline Issues and Suspension standing.
      </Card>
    );
  }

  const s = dossier.student;
  const issues = Array.isArray(dossier.disciplineIssues) ? dossier.disciplineIssues : [];

  return (
    <div className="space-y-4">
      <Card className={`p-5 flex items-center justify-between gap-4 ${dossier.suspended ? 'border-red-500/40 bg-red-600/10' : 'border-white/10 bg-white/[0.03]'}`}>
        <div className="flex items-center gap-3">
          {dossier.suspended ? <Lock size={20} className="text-red-400" /> : <ShieldCheck size={20} className="text-emerald-400" />}
          <div>
            <p className="text-sm font-black text-white">
              {s.name} ({s.institutionalId}) — {dossier.suspended ? 'Suspended (View-Only Lock)' : 'Clear Standing'}
            </p>
            {dossier.suspended && (
              <p className="text-xs text-red-300 mt-0.5">{dossier.suspensionReason || 'ERP actions locked by Admin.'}</p>
            )}
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${dossier.suspended ? 'bg-red-500/20 text-red-200' : 'bg-emerald-500/15 text-emerald-300'}`}>
          {dossier.suspended ? 'SUSPENDED' : 'CLEAR'}
        </span>
      </Card>

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
          <AlertTriangle size={16} className="text-red-500" aria-hidden="true" />
          <span>Discipline Records ({issues.length})</span>
        </h3>
        {issues.length === 0 ? (
          <p className="text-xs text-slate-400">No discipline issues recorded for this student.</p>
        ) : (
          <div className="space-y-3">
            {issues.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{item.title}</span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-300">
                    {item.severity} · {item.status}
                  </span>
                </div>
                {item.description && <p className="text-slate-300">{item.description}</p>}
                {item.actionTaken && <p className="text-[11px] text-amber-300">Action: {item.actionTaken}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default StudentDisciplineView;
