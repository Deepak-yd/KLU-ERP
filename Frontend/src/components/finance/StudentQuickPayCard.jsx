import React, { useEffect, useState } from 'react';
import { CreditCard, Lock } from 'lucide-react';
import Card from '../ui/Card.jsx';

export default function StudentQuickPayCard({ fees = [], configuredTerms = [], gatewayStatus, loading, onPayExisting }) {
  const [term, setTerm] = useState('');
  const [demandId, setDemandId] = useState('');
  const terms = configuredTerms.map(item => item.code).filter(Boolean);
  const outstanding = fees.filter(item => item.semester === term &&
    Number(item.amount) - Number(item.paidAmount || 0) > 0);
  const selected = outstanding.find(item => String(item.id) === demandId);
  const enabled = gatewayStatus?.enabled === true;
  const amount = selected ? Number(selected.amount) - Number(selected.paidAmount || 0) : 0;
  useEffect(() => {
    if (term && !terms.includes(term)) setTerm('');
    if (demandId && !outstanding.some(item => String(item.id) === demandId)) setDemandId('');
  }, [term, demandId, configuredTerms, fees]);
  const inputStyle = 'w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500';

  return <Card className="border-white/10 bg-white/[0.03] p-5 space-y-4">
    <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
      <CreditCard size={16} className="text-red-500"/> Pay an assessed fee with Razorpay
    </h2>
    <form className="grid grid-cols-1 sm:grid-cols-2 gap-4" onSubmit={event => {
      event.preventDefault();
      if (enabled && selected && !loading) onPayExisting?.([selected.id]);
    }}>
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold text-slate-300">Academic term</span>
        <select required aria-label="Select payment semester" className={inputStyle} value={term} onChange={event => {
          setTerm(event.target.value); setDemandId('');
        }}>
          <option value="">{terms.length ? 'Select academic term' : 'No configured academic terms'}</option>
          {terms.map(code => <option key={code} value={code}>{code}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold text-slate-300">Finance-issued fee demand</span>
        <select required aria-label="Select fee demand" className={inputStyle} value={demandId}
          disabled={!term || !outstanding.length} onChange={event => setDemandId(event.target.value)}>
          <option value="">{!term ? 'Select academic term first' : !outstanding.length ? 'No outstanding demand' : 'Select fee demand'}</option>
          {outstanding.map(item => <option key={item.id} value={item.id}>{item.feeHead} · INR {(Number(item.amount) - Number(item.paidAmount || 0)).toLocaleString('en-IN')}</option>)}
        </select>
      </label>
      <div className="sm:col-span-2 rounded-xl border border-white/10 p-3 text-sm text-slate-300">
        {selected ? <strong className="text-white">Outstanding amount: INR {amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong> : 'Only actual outstanding fee demands issued by finance are payable. If no demand appears, check your ledger filters or contact finance.'}
        <p className="mt-2 flex items-center gap-1.5 text-xs"><Lock size={14} className="text-emerald-400"/> Choose payment methods only in the official secure Razorpay window.</p>
      </div>
      <div className="sm:col-span-2 flex justify-end">
        <button type="submit" disabled={!selected || !enabled || loading} className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
          {loading ? 'Preparing order…' : 'Continue to Razorpay'}
        </button>
      </div>
    </form>
  </Card>;
}
