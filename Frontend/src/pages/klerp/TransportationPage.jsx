import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bus, MapPin, CheckCircle2, CreditCard, Lock } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';

const ROUTES = [
  { route: 'Route 01 · Vijayawada Benz Circle', timing: '07:20 AM', fee: '22000' },
  { route: 'Route 04 · Guntur Bus Stand', timing: '07:15 AM', fee: '24000' },
  { route: 'Route 09 · Mangalagiri Bypass', timing: '07:45 AM', fee: '18000' },
];

const TransportationPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Route Pass';
  const { can } = useRbac();
  const canRequest = can({ module: 'TRANSPORT', action: 'CREATE' });
  const canApprove = can({ module: 'TRANSPORT', action: 'APPROVE' }) || can({ module: 'TRANSPORT', action: 'EDIT' });

  const [entries, setEntries] = useState([]);
  const [stop, setStop] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/TRANSPORT').catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const requestPass = async (r) => {
    setMsg('');
    await apiFetch('/api/klerp/entries/TRANSPORT', {
      method: 'POST',
      body: JSON.stringify({
        title: r.route,
        metaValue: `Stop: ${stop || 'Main Stop'} · ${r.timing}`,
        details: `Annual Transport Fee: ${r.fee}`,
      }),
    });
    setMsg(`Transport pass requested for ${r.route}.`);
    await load();
  };

  const handleStatus = async (id, status) => {
    await apiFetch(`/api/klerp/entries/${id}/handle`, {
      method: 'POST',
      body: JSON.stringify({ status, handlerNotes: `Updated to ${status}` }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Transport Management</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">University bus routes, boarding stops &amp; pass allocation.</p>
        </div>
        {!canRequest && !canApprove && (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
            <Lock size={13} /> View Only
          </span>
        )}
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {canRequest && (
        <input
          type="text"
          placeholder="Enter your preferred boarding stop..."
          value={stop}
          onChange={(e) => setStop(e.target.value)}
          className="max-w-md w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 text-xs text-white"
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ROUTES.map((r) => (
          <div key={r.route} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Bus className="w-4 h-4 text-red-500" /> {r.route}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Pickup: {r.timing} · Fee: INR {r.fee}
            </div>
            {canRequest && (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => requestPass(r)}
                  className="w-full rounded-lg bg-red-600 hover:bg-red-700 py-2 text-xs font-semibold text-white"
                >
                  Request Bus Pass
                </button>
                <Link
                  to={`/portal/finance/fees?head=${encodeURIComponent('TRANSPORT FEE')}&amount=${encodeURIComponent(r.fee)}`}
                  className="w-full rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5 text-red-400" /> Pay Transport Fee (Razorpay)
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Bus Pass Requests ({entries.length})</div>
        {entries.length === 0 ? (
          <p className="text-xs text-slate-500">No transport requests yet.</p>
        ) : (
          entries.map((e) => (
            <div key={e.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-white">{e.ownerUsername} · {e.title} · {e.metaValue}</span>
              <div className="flex items-center gap-2">
                <RecordDetails title={e.title || 'Bus pass request'} compact fields={[{label:'Student ID',value:e.ownerUsername},{label:'Requested route',value:e.title},{label:'Boarding stop',value:e.metaValue},{label:'Status',value:e.status}]}/>
                <span className="text-emerald-400 font-semibold">{e.status}</span>
                {canApprove && e.status === 'SUBMITTED' && (
                  <button type="button" onClick={() => handleStatus(e.id, 'APPROVED')} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                    Approve
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TransportationPage;
