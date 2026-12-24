import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Sparkles, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CLUB_CATALOG = [
  { name: 'KL Coding & AI Society', category: 'Technical', silPoints: 20 },
  { name: 'Robotics & Embedded Makers', category: 'Technical', silPoints: 20 },
  { name: 'NSS & Social Immersive Wing', category: 'Social Service', silPoints: 25 },
  { name: 'Literary & Debate Guild', category: 'Cultural', silPoints: 15 },
];

const ClubsAndActivitiesPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Register to Club';
  const [entries, setEntries] = useState([]);
  const [message, setMessage] = useState('');

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/CLUBS').catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const joinClub = async (club) => {
    setMessage('');
    await apiFetch('/api/klerp/entries/CLUBS', {
      method: 'POST',
      body: JSON.stringify({
        title: club.name,
        metaValue: `${activeView} · ${club.silPoints} SIL pts`,
        details: `Category: ${club.category}`,
      }),
    });
    setMessage(`Registered for ${club.name}.`);
    await load();
  };

  const earnedSil = entries.filter((e) => e.status === 'APPROVED').length * 20;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Clubs &amp; SIL Activities</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">Clubs, events, Social Immersive Learning (SIL) points, internships &amp; trainings.</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-center">
          <div className="text-[10px] uppercase tracking-widest text-slate-400">Approved SIL Points</div>
          <div className="text-xl font-black text-emerald-400">{earnedSil}</div>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CLUB_CATALOG.map((club) => (
          <div key={club.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Users className="w-4 h-4 text-red-500" />
                <span>{club.name}</span>
              </div>
              <div className="text-xs text-slate-400">{club.category} · {club.silPoints} SIL Points</div>
            </div>
            <button
              type="button"
              onClick={() => joinClub(club)}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white"
            >
              Enroll
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Sparkles className="w-4 h-4 text-red-500" />
          <span>My Club &amp; Activity Submissions ({entries.length})</span>
        </div>
        {entries.map((e) => (
          <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
            <span className="text-white font-semibold">{e.title} <span className="text-slate-400 font-normal">({e.metaValue})</span></span>
            <span className="text-amber-400 font-semibold">{e.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClubsAndActivitiesPage;
