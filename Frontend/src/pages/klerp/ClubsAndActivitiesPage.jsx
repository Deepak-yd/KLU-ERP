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
  const [searchParams,setSearchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Register to Club';
  const [entries, setEntries] = useState([]);
  const [message, setMessage] = useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[form,setForm]=useState({title:'',details:''});
  const tabs=['Register to Club','Club Events','My SIL Points','Projects/Consultations','Fellowships/Internships','Trainings list'];
  const recordView=activeView==='Register to Club'?'Register to Club':activeView;
  const visibleEntries=activeView==='My SIL Points'?entries.filter(e=>e.status==='APPROVED'):entries.filter(e=>e.metaValue?.startsWith(recordView+' ·')||e.metaValue===recordView);
  const applicationView=['Projects/Consultations','Fellowships/Internships','Trainings list'].includes(activeView);

  const load = async () => {
    try{const data=await apiFetch('/api/klerp/entries/CLUBS');setEntries(Array.isArray(data)?data:[]);setError('');}catch(e){setError(e.message);}
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const joinClub = async (club) => {
    setMessage('');setError('');setBusy(true);
    try{await apiFetch('/api/klerp/entries/CLUBS', {
      method: 'POST',
      body: JSON.stringify({
        title: club.name,
        metaValue: `${activeView} · ${club.silPoints} SIL pts`,
        details: `Category: ${club.category}`,
      }),
    });
    setMessage(`Registration request submitted for ${club.name}.`);
    await load();}catch(e){setError(e.message);}finally{setBusy(false);}
  };

  const earnedSil = entries.filter((e)=>e.status==='APPROVED'&&e.metaValue?.startsWith("Register to Club · ")).reduce((sum,e)=>sum+(Number(e.metaValue?.match(/(\d+) SIL pts/)?.[1])||0),0);
  const submitEntry=async e=>{e.preventDefault();setBusy(true);setError('');setMessage('');try{await apiFetch('/api/klerp/entries/CLUBS',{method:'POST',body:JSON.stringify({title:form.title.trim(),metaValue:activeView,details:form.details.trim()})});setForm({title:'',details:''});await load();setMessage('Record submitted for review.');}catch(e){setError(e.message)}finally{setBusy(false)}};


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

      <div className="flex flex-wrap gap-2">{tabs.map(t=><button key={t} type="button" onClick={()=>setSearchParams({tab:t})} className={`rounded-xl px-3 py-2 text-xs font-bold ${activeView===t?'bg-red-600':'border border-white/10 bg-white/5'}`}>{t}</button>)}</div>
      {error&&<p role="alert" className="rounded-xl bg-red-500/10 p-3 text-red-300">{error}</p>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      {activeView==="Register to Club"&&<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              disabled={busy || entries.some(e=>e.title===club.name&&e.status!=="REJECTED")}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white"
            >
              {entries.some(e=>e.title===club.name&&e.status!=="REJECTED")?"Requested":"Enroll"}
            </button>
          </div>
        ))}
      </div>}
      {activeView==="Club Events"&&<p className="p-5 rounded-xl border border-white/10 text-slate-400">No club event catalog is currently published in this ERP.</p>}
      {applicationView&&<form onSubmit={submitEntry} className="rounded-xl border border-white/10 p-5 space-y-3"><label className="block">Title<input required className="block w-full rounded-lg bg-black/40 border border-white/10 p-2" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label className="block">Details<textarea required className="block w-full rounded-lg bg-black/40 border border-white/10 p-2" value={form.details} onChange={e=>setForm({...form,details:e.target.value})}/></label><button disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold">Submit for review</button></form>}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Sparkles className="w-4 h-4 text-red-500" />
          <span>{activeView==="My SIL Points"?"Approved records":"My submissions"} ({visibleEntries.length})</span>
        </div>
        {visibleEntries.length===0&&<p className="text-xs text-slate-400">No records for this view.</p>}
        {visibleEntries.map((e) => (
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
