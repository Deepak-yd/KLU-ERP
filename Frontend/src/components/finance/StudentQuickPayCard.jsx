import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard } from 'lucide-react';
import Card from '../ui/Card.jsx';

const BASE_FEE_HEADS = [
  'SEMESTER TUITION FEE',
  'EXAMINATION FEE',
  'HOSTEL FEE',
  'TRANSPORT FEE',
  'LIBRARY FINE',
  'CERTIFICATION FEE',
];

const StudentQuickPayCard = ({ initialHead, initialAmount, onStartQuickPay, loading }) => {
  const [feeHead, setFeeHead] = useState(initialHead || 'SEMESTER TUITION FEE');
  const [amount, setAmount] = useState(initialAmount || '');

  useEffect(() => {
    if (initialHead) setFeeHead(initialHead);
    if (initialAmount != null && initialAmount !== '') setAmount(String(initialAmount));
  }, [initialHead, initialAmount]);

  const headOptions = useMemo(() => {
    if (!feeHead || BASE_FEE_HEADS.includes(feeHead)) return BASE_FEE_HEADS;
    return [feeHead, ...BASE_FEE_HEADS];
  }, [feeHead]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    onStartQuickPay({ feeHead, amount: Number(amount) });
  };

  return (
    <Card className="border-white/10 bg-white/[0.03] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-white">
          <CreditCard size={16} className="text-red-500" aria-hidden="true" />
          <span>Direct ERP Fee Payment (Razorpay)</span>
        </div>
        <span className="text-[11px] text-slate-400">
          Select any campus fee head to start the 4-step Razorpay payment process
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select
          value={feeHead}
          onChange={(e) => setFeeHead(e.target.value)}
          aria-label="Select fee head"
          className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs font-semibold text-white outline-none focus:border-red-500 sm:col-span-2"
        >
          {headOptions.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>

        <input
          type="number"
          required
          min="1"
          step="1"
          placeholder="Amount (INR)"
          aria-label="Payment amount in INR"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs font-semibold text-white outline-none focus:border-red-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors disabled:opacity-50"
        >
          {loading ? 'Preparing...' : 'Proceed to Razorpay'}
        </button>
      </form>
    </Card>
  );
};

export default StudentQuickPayCard;
