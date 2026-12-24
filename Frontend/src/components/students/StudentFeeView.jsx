import React from 'react';
import { CheckCircle2, ShieldCheck, Wallet } from 'lucide-react';
import Card from '../ui/Card.jsx';

const formatCurrency = (val) => `INR ${Number(val || 0).toLocaleString('en-IN')}`;

const StudentFeeView = ({ dossier, verificationMode = false }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student to view {verificationMode ? 'fee verification receipts' : 'fee ledger details'}.
      </Card>
    );
  }

  const s = dossier.student;
  const fees = Array.isArray(dossier.fees) ? dossier.fees : [];
  const payments = Array.isArray(dossier.payments) ? dossier.payments : [];
  const feeDue = s.feeDue ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Outstanding Due</p>
          <p className={`mt-1 text-2xl font-black tabular-nums ${feeDue > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {formatCurrency(feeDue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{feeDue > 0 ? 'Verification: Pending Dues' : 'Verification: Cleared'}</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Ledger Entries</p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{fees.length}</p>
          <p className="mt-1 text-xs text-slate-400">Demands on record</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Captured Receipts</p>
          <p className="mt-1 text-2xl font-black text-emerald-400 tabular-nums">{payments.length}</p>
          <p className="mt-1 text-xs text-slate-400">Verified gateway transactions</p>
        </Card>
      </div>

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            {verificationMode ? <ShieldCheck size={16} className="text-emerald-400" /> : <Wallet size={16} className="text-red-500" />}
            <span>{verificationMode ? 'Student Fee Verification & Receipts' : 'Fee Details By Roll Number'}</span>
          </h3>
          <span className="font-mono text-xs text-red-400">{s.institutionalId}</span>
        </div>

        {verificationMode ? (
          payments.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              {feeDue === 0
                ? 'Zero fee dues pending; no online payment transactions recorded.'
                : `Fee verification pending (${formatCurrency(feeDue)} remaining).`}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-4">Receipt No</th>
                    <th className="py-2 pr-4">Fee Head</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-emerald-400">{p.receiptNo}</td>
                      <td className="py-2.5 pr-4 font-bold text-white">{p.feeHead}</td>
                      <td className="py-2.5 pr-4 tabular-nums text-white">{formatCurrency((p.amountPaise || 0) / 100)}</td>
                      <td className="py-2.5 pr-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                          <CheckCircle2 size={11} /> {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : fees.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No individual fee demands recorded. Current student balance: {formatCurrency(feeDue)}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-4">Fee Head</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Paid</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {fees.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2.5 pr-4 font-bold text-white">{f.feeHead}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-slate-200">{formatCurrency(f.amount)}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-emerald-400">{formatCurrency(f.paidAmount)}</td>
                    <td className="py-2.5 pr-4 font-black text-slate-300">{f.status}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">{f.receiptNo || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default StudentFeeView;
