import React from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Wallet } from 'lucide-react';
import Card from '../ui/Card.jsx';

const formatInr = (val) => `INR ${Number(val || 0).toLocaleString('en-IN')}`;

const FeeSummaryStrip = ({
  fees = [],
  transactionsCount = 0,
  gatewayStatus,
  canPay,
  preparingOrder,
  onPayAllDue,
  termLabel,
}) => {
  const totalAssessed = fees.reduce((s, f) => s + Number(f.amount || 0), 0);
  const totalPaid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const openDemandIds = fees
    .filter((f) => Math.max(0, Number(f.amount || 0) - Number(f.paidAmount || 0)) > 0)
    .map((f) => f.id);
  const totalDue = Math.max(0, totalAssessed - totalPaid);

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
          <span>Assessed Fees</span>
          <Wallet size={15} className="text-sky-400" />
        </div>
        <p className="text-2xl font-black text-white tabular-nums">{formatInr(totalAssessed)}</p>
        <p className="text-xs text-slate-400 break-words">{fees.length} ledger item(s) · {termLabel}</p>
      </Card>

      <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
          <span>Paid &amp; Captured</span>
          <CheckCircle2 size={15} className="text-emerald-400" />
        </div>
        <p className="text-2xl font-black text-emerald-400 tabular-nums">{formatInr(totalPaid)}</p>
        <p className="text-xs text-slate-400">{transactionsCount} Razorpay transaction(s)</p>
      </Card>

      <Card className={`p-5 space-y-2 border ${
        totalDue > 0 ? 'border-amber-500/35 bg-amber-500/[0.06]' : 'border-emerald-500/30 bg-emerald-500/[0.05]'
      }`}>
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-300">
          <span>Outstanding Balance</span>
          <ShieldCheck size={15} className={totalDue > 0 ? 'text-amber-400' : 'text-emerald-400'} />
        </div>
        <p className={`text-2xl font-black tabular-nums ${totalDue > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
          {formatInr(totalDue)}
        </p>
        {totalDue > 0 && canPay && openDemandIds.length > 0 ? (
          <button
            type="button"
            disabled={preparingOrder}
            onClick={() => onPayAllDue(openDemandIds)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white disabled:opacity-50"
          >
            {preparingOrder ? 'Starting...' : `Pay Full Balance (${formatInr(totalDue)})`}
          </button>
        ) : (
          <p className={totalDue > 0 ? "text-xs text-amber-300" : "text-xs text-slate-400"}>
            {totalDue > 0 ? "Outstanding fees remain" : "No outstanding balance in this view"}
          </p>
        )}
      </Card>

      <Card className="border-white/10 bg-white/[0.04] p-5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
          <span>Payment Gateway Mode</span>
          <CreditCard size={15} className="text-red-400" />
        </div>
        <p className="text-lg font-bold text-white">
          {gatewayStatus?.mode === 'LIVE' ? 'Live Razorpay' : gatewayStatus?.mode === 'TEST' ? 'Razorpay Test' : gatewayStatus?.mode === 'DEMO' ? 'Local Demo' : gatewayStatus?.mode === 'UNAVAILABLE' ? 'Not configured' : 'Status unavailable'}
        </p>
        <p className="text-[11px] text-slate-400">Payment methods are selected only inside hosted Razorpay Checkout.</p>
      </Card>
    </section>
  );
};

export default FeeSummaryStrip;
