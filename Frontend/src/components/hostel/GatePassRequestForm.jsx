import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const GatePassRequestForm = ({ onSubmitted, onError, roomInfo }) => {
  const [form, setForm] = useState({ hostelBlock: '', roomNo: '', reason: '', outTime: '', expectedReturn: '' });

  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch('/api/services/hostel/gate-passes', {
        method: 'POST',
        body: JSON.stringify({...form,hostelBlock:roomInfo?.hostelBlock,roomNo:roomInfo?.roomNumber}),
      });
      setForm((prev) => ({ ...prev, reason: '' }));
      await onSubmitted();
    } catch (err) {
      onError(err.message || 'Unable to submit gate pass.');
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Building2 className="w-4 h-4 text-red-500" />
        <span>Request Hostel Out-Pass</span>
      </div>
      {roomInfo?.allocationStatus!=='ALLOCATED'&&<p className="text-xs text-amber-400">A hostel room must be allocated before an out-pass can be submitted.</p>}
      <div className="grid grid-cols-2 gap-2">
        <input type="text" required placeholder="Hostel Block" value={roomInfo?.hostelBlock||''} readOnly className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
        <input type="text" required placeholder="Room No" value={roomInfo?.roomNumber||''} readOnly className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="min-w-0 text-xs text-slate-300">Departure (IST)<input type="datetime-local" required value={form.outTime} onChange={e => setForm({ ...form, outTime: e.target.value })} className="w-full min-w-0 mt-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" /></label>
        <label className="min-w-0 text-xs text-slate-300">Expected return (IST)<input type="datetime-local" required min={form.outTime || undefined} value={form.expectedReturn} onChange={e => setForm({ ...form, expectedReturn: e.target.value })} className="w-full min-w-0 mt-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" /></label>
      </div>
      <textarea maxLength={500} rows={3} required placeholder="Reason / Destination details" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
      <button type="submit" disabled={busy||roomInfo?.allocationStatus!=='ALLOCATED'} className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
        Submit Out-Pass Request
      </button>
    </form>
  );
};

export default GatePassRequestForm;
