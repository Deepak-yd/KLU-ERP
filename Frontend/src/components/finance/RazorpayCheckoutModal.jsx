import React, { useEffect, useState } from 'react';
import {
  AlertTriangle, Building2, CheckCircle2, CreditCard, Download,
  Loader2, Lock, QrCode, ShieldCheck, Smartphone, Wallet, X
} from 'lucide-react';
import { apiFetch } from '../../utils/api.js';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: Smartphone, hint: 'GPay, PhonePe, Paytm UPI' },
  { id: 'CARD', label: 'Card', icon: CreditCard, hint: 'Visa, Mastercard, RuPay' },
  { id: 'NETBANKING', label: 'NetBanking', icon: Building2, hint: 'SBI, HDFC, ICICI, Axis' },
  { id: 'WALLET', label: 'Wallets', icon: Wallet, hint: 'PhonePe, Amazon Pay, Paytm' },
];

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank'];

const PROCESS_STEPS = [
  'Initializing Razorpay Order & Checksum',
  'Authorizing Payment Instrument',
  'Verifying HMAC-SHA256 Gateway Signature',
  'Syncing Fee Ledger, Hall Ticket & No-Due Clearance',
];

const RazorpayCheckoutModal = ({
  open,
  orders = [],
  initialMethod = 'UPI',
  onClose,
  onCompleted,
  onDownloadReceipt,
}) => {
  const [phase, setPhase] = useState('checkout'); // checkout | processing | success | failed
  const [method, setMethod] = useState(initialMethod);
  const [upiId, setUpiId] = useState('');
  const [cardLast4, setCardLast4] = useState('4111 1111 1111 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('424');
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState('PhonePe Wallet');
  const [completedStepIdx, setCompletedStepIdx] = useState(-1);
  const [capturedTxs, setCapturedTxs] = useState([]);
  const [error, setError] = useState('');

  const primaryOrder = orders[0] || null;
  const totalInr = orders.reduce((sum, o) => sum + Number(o.amountPaise || 0) / 100, 0);

  useEffect(() => {
    if (open) {
      setPhase('checkout');
      setMethod(initialMethod || 'UPI');
      setUpiId(primaryOrder?.prefillName ? `${primaryOrder.prefillName.toLowerCase().replace(/[^a-z0-9]/g, '')}@okicici` : 'student@okicici');
      setCompletedStepIdx(-1);
      setCapturedTxs([]);
      setError('');
    }
  }, [open, initialMethod, primaryOrder?.orderId]);

  if (!open || !primaryOrder) return null;

  const instrumentSummary = method === 'UPI'
    ? `UPI (${upiId || 'student@okicici'})`
    : method === 'CARD'
      ? `Card (•••• ${cardLast4.replace(/\s+/g, '').slice(-4) || '4242'})`
      : method === 'NETBANKING'
        ? `NetBanking (${selectedBank})`
        : `Wallet (${selectedWallet})`;

  const pause = (ms) => new Promise((r) => window.setTimeout(r, ms));

  const handleAuthorizeAndPay = async (e) => {
    e.preventDefault();
    setError('');

    if (method === 'UPI' && (!upiId || !upiId.includes('@'))) {
      setError('Enter a valid UPI ID (example: student@okicici).');
      return;
    }

    setPhase('processing');
    setCompletedStepIdx(0);

    try {
      const results = [];
      for (const order of orders) {
        if (order.devStubMode) {
          await pause(280);
          setCompletedStepIdx(1);
          const paymentId = `pay_${method.toLowerCase()}_${Date.now().toString().slice(-8)}`;
          const { razorpaySignature } = await apiFetch('/api/finance/razorpay/simulate-signature', {
            method: 'POST',
            body: JSON.stringify({ orderId: order.orderId, paymentId }),
          });
          await pause(280);
          setCompletedStepIdx(2);
          const captured = await apiFetch('/api/finance/razorpay/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpayOrderId: order.orderId,
              razorpayPaymentId: paymentId,
              razorpaySignature,
            }),
          });
          await pause(250);
          setCompletedStepIdx(3);
          results.push(captured);
        } else {
          const loaded = await loadRazorpayScript();
          if (!loaded) throw new Error('Failed to load Razorpay Checkout SDK.');
          setCompletedStepIdx(1);
          const captured = await new Promise((resolve, reject) => {
            const rzp = new window.Razorpay({
              key: order.keyId,
              amount: order.amountPaise,
              currency: order.currency,
              name: 'KL University ERP',
              description: order.feeHead,
              order_id: order.orderId,
              prefill: { name: order.prefillName, email: order.prefillEmail },
              theme: { color: '#dc2626' },
              handler: async (res) => {
                try {
                  setCompletedStepIdx(2);
                  const tx = await apiFetch('/api/finance/razorpay/verify', {
                    method: 'POST',
                    body: JSON.stringify({
                      razorpayOrderId: res.razorpay_order_id,
                      razorpayPaymentId: res.razorpay_payment_id,
                      razorpaySignature: res.razorpay_signature,
                    }),
                  });
                  setCompletedStepIdx(3);
                  resolve(tx);
                } catch (verifyErr) {
                  reject(verifyErr);
                }
              },
              modal: {
                ondismiss: () => reject(new Error('Razorpay payment window closed before completion.')),
              },
            });
            rzp.open();
          });
          results.push(captured);
        }
      }

      setCapturedTxs(results);
      setPhase('success');
      if (onCompleted) {
        await onCompleted(results, instrumentSummary);
      }
    } catch (err) {
      setError(err.message || 'Razorpay payment authorization failed.');
      setPhase('failed');
    }
  };

  const handleCancelOrder = async () => {
    try {
      for (const order of orders) {
        await apiFetch('/api/finance/razorpay/fail', {
          method: 'POST',
          body: JSON.stringify({ orderId: order.orderId, reason: 'Cancelled by user at Razorpay checkout' }),
        }).catch(() => null);
      }
    } finally {
      onClose();
    }
  };

  const stepperActive = phase === 'checkout' ? 1 : phase === 'processing' ? 2 : 3;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Razorpay ERP Payment Gateway"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-white/15 bg-[#0f1015] text-white shadow-2xl"
      >
        <div className="bg-gradient-to-r from-red-700 via-red-600 to-rose-700 px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 border border-white/25">
              <ShieldCheck size={22} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-red-100">
                Razorpay × KL University ERP
              </p>
              <h2 className="text-lg font-black tracking-tight text-white">
                Pay INR {totalInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-black/30 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
              {primaryOrder.devStubMode ? 'Test Gateway' : 'Live Razorpay'}
            </span>
            {phase !== 'processing' && (
              <button
                type="button"
                onClick={phase === 'checkout' ? handleCancelOrder : onClose}
                aria-label="Close payment gateway"
                className="rounded-xl p-2 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        <div className="border-b border-white/10 bg-white/[0.02] px-6 py-3 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider">
          {['1. Order', '2. Method', '3. Verify', '4. Receipt'].map((stepLabel, idx) => (
            <div
              key={stepLabel}
              className={`flex items-center gap-1.5 ${
                idx <= stepperActive ? 'text-emerald-400' : 'text-slate-500'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${idx <= stepperActive ? 'bg-emerald-400' : 'bg-slate-600'}`} />
              <span>{stepLabel}</span>
            </div>
          ))}
        </div>

        <div className="p-6 space-y-5">
          {phase === 'checkout' && (
            <form onSubmit={handleAuthorizeAndPay} className="space-y-5">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Student / Payer</p>
                  <p className="mt-0.5 font-bold text-white truncate">{primaryOrder.prefillName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{primaryOrder.prefillEmail}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Fee Head(s)</p>
                  <p className="mt-0.5 font-bold text-white">
                    {orders.length === 1 ? primaryOrder.feeHead : `${orders.length} Fee Demands`}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">{primaryOrder.receiptNo}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Razorpay Order</p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-emerald-400 truncate">{primaryOrder.orderId}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Select Payment Method
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMethod(m.id);
                        setError('');
                      }}
                      className={`rounded-2xl border p-3 text-left transition-all ${
                        method === m.id
                          ? 'border-red-500 bg-red-600/15 text-white'
                          : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <m.icon size={16} className={method === m.id ? 'text-red-400' : 'text-slate-400'} />
                      <p className="mt-2 text-xs font-black">{m.label}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{m.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {method === 'UPI' && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <label className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                        UPI ID / VPA
                      </label>
                      <input
                        type="text"
                        required
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="student@okicici"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500"
                      />
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 p-3 flex items-center gap-2 text-xs text-slate-300">
                      <QrCode size={28} className="text-red-400" />
                      <div>
                        <p className="font-bold text-white">UPI Auto-Verify</p>
                        <p className="text-[10px] text-slate-400">GPay · PhonePe · Paytm</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {method === 'CARD' && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-3 block">
                    <span className="mb-1 block text-[10px] font-black uppercase tracking-widest text-slate-400">Card Number</span>
                    <input
                      type="text"
                      required
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-red-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-black uppercase tracking-widest text-slate-400">Expiry (MM/YY)</span>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-red-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-black uppercase tracking-widest text-slate-400">CVV</span>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-red-500"
                    />
                  </label>
                </div>
              )}

              {method === 'NETBANKING' && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BANKS.map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                        selectedBank === bank
                          ? 'border-red-500 bg-red-600/15 text-white'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      {bank}
                    </button>
                  ))}
                </div>
              )}

              {method === 'WALLET' && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {['PhonePe Wallet', 'Amazon Pay', 'Paytm Postpaid'].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                        selectedWallet === w
                          ? 'border-red-500 bg-red-600/15 text-white'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Lock size={13} className="text-emerald-400" />
                  256-bit HMAC-SHA256 Secured Checkout
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCancelOrder}
                    className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-300 hover:bg-white/5"
                  >
                    Cancel Payment
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-red-600/25"
                  >
                    Authorize &amp; Pay INR {totalInr.toLocaleString('en-IN')}
                  </button>
                </div>
              </div>
            </form>
          )}

          {phase === 'processing' && (
            <div className="py-6 space-y-5">
              <div className="flex items-center gap-3">
                <Loader2 size={24} className="animate-spin text-red-500" />
                <div>
                  <h3 className="text-base font-black text-white">Processing Razorpay Transaction...</h3>
                  <p className="text-xs text-slate-400">Please wait while we verify signature and sync ERP records.</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {PROCESS_STEPS.map((label, idx) => {
                  const done = idx <= completedStepIdx;
                  const active = idx === completedStepIdx + 1;
                  return (
                    <div
                      key={label}
                      className={`rounded-xl border p-3.5 text-xs flex items-center justify-between ${
                        done
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : active
                            ? 'border-red-500/30 bg-red-500/10 text-white'
                            : 'border-white/10 bg-white/[0.02] text-slate-500'
                      }`}
                    >
                      <span className="font-semibold">{label}</span>
                      {done ? <CheckCircle2 size={16} className="text-emerald-400" /> : active ? <Loader2 size={15} className="animate-spin text-red-400" /> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {phase === 'success' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Payment Captured</p>
                  <h3 className="text-lg font-black text-white">
                    INR {totalInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Paid Successfully
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    Method: {instrumentSummary} · Fee Ledger, Hall Ticket Gate &amp; No-Due Clearance synced automatically.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {capturedTxs.map((tx) => (
                  <div key={tx.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-black text-white">{tx.receiptNo} · {tx.feeHead}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        Order: {tx.razorpayOrderId} · Payment ID: {tx.razorpayPaymentId}
                      </p>
                    </div>
                    {onDownloadReceipt && (
                      <button
                        type="button"
                        onClick={() => onDownloadReceipt(tx)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-[11px] font-black uppercase text-white"
                      >
                        <Download size={13} /> Download Receipt
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white"
                >
                  Done &amp; Return to Fee Ledger
                </button>
              </div>
            </div>
          )}

          {phase === 'failed' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-5 flex items-start gap-3">
                <AlertTriangle size={22} className="mt-0.5 flex-shrink-0 text-red-400" />
                <div>
                  <h3 className="text-base font-black text-white">Payment Could Not Be Completed</h3>
                  <p className="mt-1 text-xs text-red-200">{error || 'The transaction was interrupted.'}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={handleCancelOrder} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold text-slate-300">
                  Close
                </button>
                <button type="button" onClick={() => setPhase('checkout')} className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2 text-xs font-black uppercase text-white">
                  Retry Payment
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default RazorpayCheckoutModal;
