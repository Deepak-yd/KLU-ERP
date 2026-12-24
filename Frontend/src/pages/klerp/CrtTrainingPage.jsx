import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2, Calendar } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CRT_BATCHES = [
  { batch: 'CRT-APT-01', topic: 'Quantitative Aptitude & Logical Reasoning', schedule: 'Mon / Wed · 16:00', trainer: 'TPO Aptitude Cell' },
  { batch: 'CRT-DSA-02', topic: 'Competitive Coding & System Design', schedule: 'Tue / Thu · 16:00', trainer: 'TPO Tech Mentors' },
  { batch: 'CRT-HR-03', topic: 'Mock Interviews & Group Discussions', schedule: 'Fri · 15:00', trainer: 'Corporate Relations' },
];

const CrtTrainingPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'CRT Schedule';
  const [entries, setEntries] = useState([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/CRT').catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const enroll = async (b) => {
    setMsg('');
    await apiFetch('/api/klerp/entries/CRT', {
      method: 'POST',
      body: JSON.stringify({
        title: `${b.batch} · ${b.topic}`,
        metaValue: `${activeView} · ${b.schedule}`,
        details: `Trainer: ${b.trainer}`,
      }),
    });
    setMsg(`Enrolled in ${b.batch}.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Campus Recruitment Training</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Placement readiness batches, mock scores &amp; attendance · Handled by TPO.</p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CRT_BATCHES.map((b) => (
          <div key={b.batch} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-red-400">
              <Award className="w-4 h-4" /> {b.batch}
            </div>
            <div className="text-sm font-bold text-white">{b.topic}</div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {b.schedule}
            </div>
            <button
              type="button"
              onClick={() => enroll(b)}
              className="w-full rounded-lg bg-red-600 hover:bg-red-700 py-2 text-xs font-semibold text-white"
            >
              Enroll Batch
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">My CRT Records ({entries.length})</div>
        {entries.map((e) => (
          <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
            <span className="text-white">{e.title} ({e.metaValue})</span>
            <span className="text-emerald-400 font-semibold">{e.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CrtTrainingPage;
