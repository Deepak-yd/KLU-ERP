import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Hourglass, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const ASSESSMENTS = [
  { name: 'Analytical & Problem Solving Index', duration: '30 mins', traits: 'Logic, Pattern Recognition' },
  { name: 'Career Personality & Leadership Fit', duration: '25 mins', traits: 'Leadership, Teamwork, Communication' },
];

const PsychometricTestsPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Available Tests';
  const [entries, setEntries] = useState([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/PSYCHOMETRIC').catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const startAssessment = async (a) => {
    setMsg('');
    await apiFetch('/api/klerp/entries/PSYCHOMETRIC', {
      method: 'POST',
      body: JSON.stringify({
        title: a.name,
        metaValue: `${activeView} · ${a.duration}`,
        details: `Traits evaluated: ${a.traits}`,
      }),
    });
    setMsg(`Assessment "${a.name}" recorded for TPO / Mentor review.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Psychometric &amp; Aptitude</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Career readiness &amp; behavioural assessments · Handled by TPO &amp; Faculty Mentor.</p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ASSESSMENTS.map((a) => (
          <div key={a.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Hourglass className="w-4 h-4 text-red-500" /> {a.name}
            </div>
            <div className="text-xs text-slate-400">{a.duration} · {a.traits}</div>
            <button
              type="button"
              onClick={() => startAssessment(a)}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white"
            >
              Start / Submit Assessment
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Assessment History ({entries.length})</div>
        {entries.map((e) => (
          <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
            <span className="text-white">{e.title}</span>
            <span className="text-amber-400 font-semibold">{e.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PsychometricTestsPage;
