import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const GatePassRequestForm = ({ onSubmitted, onError }) => {
  const [form, setForm] = useState({ hostelBlock: 'Block A', roomNo: '', reason: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/services/hostel/gate-passes', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm((prev) => ({ ...prev, reason: '' }));
      await onSubmitted();
    } catch (err) {
      onError(err.message || 'Unable to submit gate pass.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Building2 className="w-4 h-4 text-red-500" />
        <span>Request Hostel Out-Pass</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input type="text" required placeholder="Hostel Block" value={form.hostelBlock} onChange={(e) => setForm({ ...form, hostelBlock: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
        <input type="text" required placeholder="Room No" value={form.roomNo} onChange={(e) => setForm({ ...form, roomNo: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
      </div>
      <textarea rows={3} required placeholder="Reason / Destination details" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
      <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
        Submit Out-Pass Request
      </button>
    </form>
  );
};

export default GatePassRequestForm;
