import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LifeBuoy, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';

const TicketingSupportPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Maintenance Tickets';
  const { can } = useRbac();
  const canCreate = can({ module: 'INFRASTRUCTURE', action: 'CREATE' });
  const canResolve = can({ module: 'INFRASTRUCTURE', action: 'APPROVE' }) || can({ module: 'INFRASTRUCTURE', action: 'EDIT' });

  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState({ location: 'ERP / IT Helpdesk', issue: '', priority: 'MEDIUM' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try { const data = await apiFetch('/api/services/maintenance/tickets'); setTickets(Array.isArray(data) ? data : []); } catch (err) { setError(err.message || 'Unable to load tickets.'); }
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const raise = async (e) => {
    e.preventDefault();
    if (busy) return;
    setMsg(''); setError(''); setBusy(true);
    try { await apiFetch('/api/services/maintenance/tickets', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg('Support / maintenance ticket logged.');
    setForm({ ...form, issue: '' });
    await load();
    } catch(err) { setError(err.message || 'Unable to submit ticket.'); } finally { setBusy(false); }
  };

  const resolve = async (id) => {
    if (busy) return;
    setMsg(''); setError(''); setBusy(true);
    try { await apiFetch(`/api/services/maintenance/tickets/${id}/resolve`, { method: 'POST' }); setMsg('Ticket resolved.'); await load(); } catch(err) { setError(err.message || 'Unable to resolve ticket.'); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Maintenance &amp; Infrastructure</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Hostel, classroom, lab &amp; campus maintenance tickets.</p>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}
      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canCreate && (
          <form onSubmit={raise} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <LifeBuoy className="w-4 h-4 text-red-500" />
              <span>Log Maintenance Ticket</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white">
                <option value="Hostel Block">Hostel Block</option>
                <option value="ERP / IT Helpdesk">ERP / IT Helpdesk</option>
                <option value="Wi-Fi & Network">Wi-Fi &amp; Network</option>
                <option value="Classroom / Lab">Classroom / Lab</option>
              </select>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white">
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
            </div>
            <textarea rows={3} required placeholder="Describe the issue..." value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
            <button disabled={busy} type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
              Submit Ticket
            </button>
          </form>
        )}

        <div className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2 ${!canCreate ? 'lg:col-span-2' : ''}`}>
          <div className="text-sm font-bold text-white">Ticket Queue ({tickets.length})</div>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500">No tickets logged.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{t.location} · {t.priority}</span>
                  <span className="text-amber-400 font-semibold">{t.status}</span>
                </div>
                <p className="text-slate-300">{t.issue}</p>
                {canResolve && ['OPEN','ASSIGNED'].includes(t.status) && (
                  <button disabled={busy} type="button" onClick={() => resolve(t.id)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketingSupportPage;
