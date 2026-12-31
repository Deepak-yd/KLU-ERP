import React, { useEffect, useState } from 'react';
import { Compass, CheckCircle2, ArrowUp, ArrowDown } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const DEFAULT_CHOICES = [
  'Placement',
  'Higher education',
  'Social Service',
  'Research & Development',
  'Entrepreneurship',
  'Others',
];

const CareerChoicePage = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [choices, setChoices] = useState(DEFAULT_CHOICES);
  const [savedEntries, setSavedEntries] = useState([]);
  const [message, setMessage] = useState('');
  const [error,setError]=useState(''),[saving,setSaving]=useState(false);

  const load = async () => {
    try { const data=await apiFetch('/api/klerp/entries/CAREER_CHOICE');const rows=Array.isArray(data)?data:[];setSavedEntries(rows);
      const ranking=rows[0]?.metaValue?.split(' | ').map(item=>item.replace(/^\d+\.\s*/,''))||[];
      if(ranking.length===DEFAULT_CHOICES.length&&new Set(ranking).size===DEFAULT_CHOICES.length&&ranking.every(c=>DEFAULT_CHOICES.includes(c)))setChoices(ranking);
      setError('');
    } catch(e){setError(e.message);}
  };

  useEffect(() => {
    load();
  }, []);

  const move = (idx, dir) => {
    const next = [...choices];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setChoices(next);
  };

  const savePriorities = async () => {
    setMessage('');setError('');setSaving(true);
    try{await apiFetch('/api/klerp/entries/CAREER_CHOICE', {
      method: 'POST',
      body: JSON.stringify({
        title: `Priority 1: ${choices[0]}`,
        metaValue: choices.map((c, i) => `${i + 1}. ${c}`).join(' | '),
        details: 'Student Career Choice Priority Ranking',
      }),
    });
    setMessage('Career Choice priorities saved and shared with TPO.');
    await load();
    }catch(e){setError(e.message);}finally{setSaving(false);}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Training &amp; Placement</p>
          <h1 className="text-3xl font-black tracking-tight text-white">Student Career Choice Options</h1>
          <p className="text-sm text-slate-400">Rank your career preferences from Priority 1 to 6 · Handled by TPO.</p>
        </div>
        <button
          type="button"
          onClick={savePriorities}
          disabled={saving}
          className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-bold text-white"
        >
          Save Priority Order
        </button>
      </div>

      {error&&<p role="alert" className="rounded-xl bg-red-500/10 p-3 text-red-300">{error}</p>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 overflow-x-auto">
        <div className="flex items-center gap-2 text-sm font-bold text-white mb-4">
          <Compass className="w-4 h-4 text-red-500" />
          <span>Priority Matrix</span>
        </div>
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-2 pr-4">University ID</th>
              <th className="py-2 pr-4">Priority</th>
              <th className="py-2 pr-4">Career Choice</th>
              <th className="py-2 text-right">Reorder</th>
            </tr>
          </thead>
          <tbody>
            {choices.map((choice, idx) => (
              <tr key={choice} className="border-b border-white/5">
                <td className="py-3 pr-4 font-mono text-slate-400">{user.username}</td>
                <td className="py-3 pr-4 font-black text-white">{idx + 1}</td>
                <td className="py-3 pr-4 font-semibold text-white">{choice}</td>
                <td className="py-3 text-right space-x-1">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="rounded bg-white/10 hover:bg-white/20 p-1.5 text-white disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === choices.length - 1}
                    className="rounded bg-white/10 hover:bg-white/20 p-1.5 text-white disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {savedEntries.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Submitted Career Choice Logs</div>
          {savedEntries.map((e) => (
            <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-300 flex justify-between">
              <span><strong className="text-white">{e.ownerUsername}</strong> · {e.metaValue}</span>
              <span className="text-emerald-400 font-semibold">{e.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CareerChoicePage;
