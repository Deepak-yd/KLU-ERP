import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCircle2, FileCheck2, Landmark, Send } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CERTIFICATES = [
  'Bonafide Certificate',
  'Official Transcript (QR Verified)',
  'Transfer Certificate (TC)',
  'Migration Certificate',
  'Medium of Instruction Certificate',
];

const RegistrarOfficePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Apply Certificate';
  let user = {};
  try {
    user = JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    user = {};
  }
  const isRegistrar = user?.role === 'ADMIN';

  const [entries, setEntries] = useState([]);
  const [noDue, setNoDue] = useState(null);
  const [circulars, setCirculars] = useState([]);
  const [circularText, setCircularText] = useState('');
  const [form, setForm] = useState({ type: CERTIFICATES[0], purpose: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [entriesData, noDueList, notifInbox] = await Promise.all([
        apiFetch('/api/klerp/entries/REGISTRAR_OFFICE').catch(() => []),
        apiFetch('/api/klerp/nodue').catch(() => []),
        apiFetch('/api/klerp/notifications').catch(() => ({ notifications: [] })),
      ]);
      setEntries(Array.isArray(entriesData) ? entriesData : []);
      const ndArr = Array.isArray(noDueList) ? noDueList : [];
      const matched = ndArr.find((n) => n.studentUsername === user?.username) || ndArr[0] || null;
      setNoDue(matched);
      const notifList = Array.isArray(notifInbox?.notifications) ? notifInbox.notifications : [];
      const regOnly = notifList.filter((n) => (n.sourceModule || '').toUpperCase() === 'REGISTRAR_OFFICE');
      setCirculars(regOnly.length > 0 ? regOnly : notifList);
    } catch (error) {
      setErr(error.message || 'Unable to load Registrar Office data.');
    }
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const requiresNoDue = /TRANSFER CERTIFICATE|TRANSCRIPT|MIGRATION/i.test(form.type);
  const noDueCleared = String(noDue?.status || '').toUpperCase() === 'CLEARED';
  const clearedNodeCount = noDue
    ? [
        noDue.libraryCleared,
        noDue.hostelCleared,
        noDue.accountsCleared,
        noDue.transportCleared,
        noDue.storeCleared,
        noDue.departmentCleared,
      ].filter(Boolean).length
    : 0;

  const applyCert = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiFetch('/api/klerp/entries/REGISTRAR_OFFICE', {
        method: 'POST',
        body: JSON.stringify({
          title: form.type,
          metaValue: 'QR-VERIFIED REQUEST',
          details: form.purpose,
        }),
      });
      setMsg(`Requested ${form.type} (Workflow W11: Academic Office → No-Dues → Registrar).`);
      setForm({ ...form, purpose: '' });
      await load();
    } catch (error) {
      setErr(error.message || 'Unable to submit certificate request.');
    }
  };

  const approveCert = async (id) => {
    setErr('');
    setMsg('');
    try {
      await apiFetch(`/api/klerp/entries/${id}/handle`, {
        method: 'POST',
        body: JSON.stringify({ status: 'APPROVED', handlerNotes: 'Issued with QR seal' }),
      });
      setMsg(`Certificate request #${id} approved with QR verification.`);
      await load();
    } catch (error) {
      setErr(error.message || 'Unable to approve certificate request.');
    }
  };

  const publishCircular = async (e) => {
    e.preventDefault();
    if (!circularText.trim()) return;
    setErr('');
    setMsg('');
    try {
      await apiFetch('/api/klerp/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: 'ALL',
          type: 'INFO',
          text: circularText.trim(),
          sourceModule: 'REGISTRAR_OFFICE',
        }),
      });
      setCircularText('');
      setMsg('Registrar circular published to My Circulars List.');
      await load();
    } catch (error) {
      setErr(error.message || 'Unable to publish circular.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Registrar Office</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">Official certificates, transcripts, W11 No-Due verification &amp; circulars.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['Apply Certificate', 'My Circulars List'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSearchParams({ tab })}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeView === tab
                  ? 'bg-red-600 text-white'
                  : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 text-xs ${
          noDueCleared
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {noDueCleared ? <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 text-amber-400 shrink-0" />}
          <div>
            <div className="font-bold">
              W11 Prerequisite · 6-Node No-Due Clearance: {noDue?.status || 'NOT REQUESTED'} ({clearedNodeCount}/6 Cleared)
            </div>
            <div className="text-[11px] opacity-90 mt-0.5">
              {noDueCleared
                ? 'All 6 departments cleared — Transfer Certificate (TC), Official Transcript & Migration Certificate unlocked.'
                : 'Transfer Certificate (TC), Official Transcript, and Migration Certificate require 6/6 No-Due clearance before submission.'}
            </div>
          </div>
        </div>
        <Link
          to="/portal/klerp/nodue?tab=Apply+for+No+Dues"
          className="rounded-xl border border-white/20 bg-black/30 hover:bg-black/50 px-3 py-1.5 font-bold text-white whitespace-nowrap"
        >
          Open Nodue Clearance →
        </Link>
      </div>

      {err && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={applyCert} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Landmark className="w-4 h-4 text-red-500" />
            <span>Request Official Document</span>
          </div>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          >
            {CERTIFICATES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {requiresNoDue && !noDueCleared && !isRegistrar && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
              W11 Hold: {form.type} requires 6/6 Nodue clearance.{' '}
              <Link to="/portal/klerp/nodue?tab=Apply+for+No+Dues" className="underline font-bold text-white">
                Complete Nodue first
              </Link>
              .
            </div>
          )}
          <textarea
            rows={3}
            required
            placeholder="Purpose (e.g. Visa, Bank Loan, Higher Studies)"
            value={form.purpose}
            onChange={(e) => setForm({ ...form, purpose: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
            Submit Request
          </button>
        </form>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FileCheck2 className="w-4 h-4 text-red-500" />
            <span>Certificate Requests ({entries.length})</span>
          </div>
          {entries.length === 0 ? (
            <p className="text-xs text-slate-500">No certificate requests submitted yet.</p>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{e.title} · {e.ownerUsername}</span>
                  <span className="text-emerald-400 font-semibold">{e.status}</span>
                </div>
                <p className="text-slate-400">{e.details}</p>
                {e.handlerNotes && <p className="text-emerald-300">Note: {e.handlerNotes}</p>}
                <RecordDetails title={e.title} fields={[{label:'Request',value:e.title},{label:'Applicant ID',value:e.ownerUsername},{label:'Status',value:e.status},{label:'Submitted details',value:e.details},{label:'Registrar note',value:e.handlerNotes}]}/>
                {isRegistrar && e.status === 'SUBMITTED' && (
                  <button
                    type="button"
                    onClick={() => approveCert(e.id)}
                    className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold"
                  >
                    Approve &amp; Issue QR
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className={`rounded-2xl border bg-white/[0.03] p-5 space-y-3 ${activeView === 'My Circulars List' ? 'border-red-500/50 ring-1 ring-red-500/30' : 'border-white/10'}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Bell className="w-4 h-4 text-red-500" />
            <span>My Circulars List ({circulars.length})</span>
          </div>
          <span className="text-[11px] text-slate-400">Official notices from Registrar Office &amp; Academic Control</span>
        </div>

        {isRegistrar && (
          <form onSubmit={publishCircular} className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              placeholder="Publish official Registrar Office circular / notice..."
              value={circularText}
              onChange={(e) => setCircularText(e.target.value)}
              className="flex-1 min-w-[220px] rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white">
              <Send className="w-3.5 h-3.5" /> Broadcast Circular
            </button>
          </form>
        )}

        {circulars.length === 0 ? (
          <p className="text-xs text-slate-500">No Registrar circulars published yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto">
            {circulars.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{c.sourceModule || 'UNIVERSITY'}</span>
                  <span className="text-[10px] font-mono text-slate-400">{c.createdAt ? c.createdAt.slice(0, 10) : 'LIVE'}</span>
                </div>
                <p className="text-slate-300 line-clamp-3">{c.text}</p><RecordDetails title={`Circular · ${c.sourceModule || 'UNIVERSITY'}`} fields={[{label:'Source',value:c.sourceModule || 'UNIVERSITY'},{label:'Published date',value:c.createdAt?c.createdAt.slice(0,10):'LIVE'},{label:'Full circular text',value:c.text}]}/>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RegistrarOfficePage;
