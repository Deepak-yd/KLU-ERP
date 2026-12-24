import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Landmark, FileCheck2, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CERTIFICATES = [
  'Bonafide Certificate',
  'Official Transcript (QR Verified)',
  'Transfer Certificate (TC)',
  'Migration Certificate',
  'Medium of Instruction Certificate',
];

const RegistrarOfficePage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Apply Certificate';
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isRegistrar = user?.role === 'ADMIN';

  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({ type: CERTIFICATES[0], purpose: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/REGISTRAR_OFFICE').catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const applyCert = async (e) => {
    e.preventDefault();
    setMsg('');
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
  };

  const approveCert = async (id) => {
    await apiFetch(`/api/klerp/entries/${id}/handle`, {
      method: 'POST',
      body: JSON.stringify({ status: 'APPROVED', handlerNotes: 'Issued with QR seal' }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Registrar Office</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Official certificates, transcripts &amp; student records · Workflow W11.</p>
      </div>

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
          {entries.map((e) => (
            <div key={e.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="font-bold text-white">{e.title} · {e.ownerUsername}</span>
                <span className="text-emerald-400 font-semibold">{e.status}</span>
              </div>
              <p className="text-slate-400">{e.details}</p>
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
          ))}
        </div>
      </div>
    </div>
  );
};

export default RegistrarOfficePage;
