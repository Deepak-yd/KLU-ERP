import RecordDetails from '../ui/RecordDetails.jsx';
import React from 'react';
import { Download, RotateCcw, ShieldCheck } from 'lucide-react';
import { Can } from '../../context/RbacContext.jsx';

const PaymentTransactionsList = ({
  transactions = [],
  currentUsername,
  canApproveRefund,
  onDownloadReceipt,
  onRefundTransaction,
}) => {
  if (transactions.length === 0) return null;

  return (
    <div className="liquid-glass-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Razorpay Payment Transactions &amp; Records
        </div>
        <span className="text-[11px] font-semibold text-slate-400">{transactions.length} transactions</span>
      </div>
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {transactions.map((tx) => {
          const sameCollector = tx.collectedBy && currentUsername && tx.collectedBy.toLowerCase() === currentUsername.toLowerCase();
          return (
            <div key={tx.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-white">{tx.receiptNo}</strong> · {tx.studentUsername} · {tx.feeHead}
                <div className="text-[11px] text-slate-400 font-mono">
                  Order: {tx.razorpayOrderId} · Payment: {tx.razorpayPaymentId} · INR {(tx.amountPaise / 100).toFixed(2)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RecordDetails title={tx.receiptNo || 'Payment transaction'} fields={[{label:'Receipt',value:tx.receiptNo},{label:'Student ID',value:tx.studentUsername},{label:'Fee head',value:tx.feeHead},{label:'Order ID',value:tx.razorpayOrderId},{label:'Payment ID',value:tx.razorpayPaymentId},{label:'Amount',value:Number.isFinite(tx.amountPaise)?`INR ${(tx.amountPaise/100).toFixed(2)}`:null},{label:'Status',value:tx.status}]}/>
                <span className={`font-bold ${
                  tx.status === 'CAPTURED'
                    ? 'text-emerald-400'
                    : tx.status === 'REFUNDED'
                      ? 'text-amber-400'
                      : ['CREATED', 'TEST_CAPTURED'].includes(tx.status)
                        ? 'text-sky-400'
                        : 'text-red-400'
                }`}>
                  {tx.status}
                </span>
                {tx.status === 'CAPTURED' && (
                  <button
                    type="button"
                    onClick={() => onDownloadReceipt(tx)}
                    className="inline-flex items-center gap-1 rounded bg-white/10 hover:bg-white/20 px-2.5 py-1 text-white font-semibold"
                  >
                    <Download className="w-3 h-3" /> Payment Record
                  </button>
                )}
                {tx.status === 'CAPTURED' && canApproveRefund && (
                  <Can
                    module="FEES"
                    action="APPROVE"
                    sodBlockedReason={sameCollector ? 'SoD: Collector cannot refund own Razorpay transaction.' : ''}
                  >
                    <button
                      type="button"
                      onClick={() => onRefundTransaction(tx.id)}
                      className="inline-flex items-center gap-1 rounded bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-white font-semibold"
                    >
                      <RotateCcw className="w-3 h-3" /> Razorpay Refund
                    </button>
                  </Can>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PaymentTransactionsList;
