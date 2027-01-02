import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';
import { assertConfirmedTransaction, checkoutMode, loadRazorpayScript, providerVerificationPayload } from '../../utils/razorpayCheckout.js';

const PROCESS_STEPS = ['Preparing order', 'Secure checkout', 'Confirming capture', 'Syncing ERP records'];

export default function RazorpayCheckoutModal({ open, orders = [], onClose, onCompleted, onDownloadReceipt }) {
  const [phase, setPhase] = useState('checkout');
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [capturedTxs, setCapturedTxs] = useState([]);
  const [verificationOnly, setVerificationOnly] = useState(false);
  const confirmed = useRef(new Map());
  const awaitingVerification = useRef(new Map());
  const busy = useRef(false);
  const primary = orders[0];
  const orderKey = orders.map(order => order.orderId).join('|');
  const mode = primary ? checkoutMode(primary) : 'LIVE';
  const totalInr = orders.reduce((sum, order) => sum + Number(order.amountPaise || 0) / 100, 0);
  const currency = amount => amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  useEffect(() => {
    if (!open) return;
    setPhase('checkout');
    setError('');
    setStep(0);
    setCapturedTxs([]);
    setVerificationOnly(false);
    confirmed.current = new Map();
    awaitingVerification.current = new Map();
    busy.current = false;
  }, [open, orderKey]);

  if (!open || !primary) return null;

  const verify = async (order, payload) => {
    // Retain the callback before awaiting network; retries verify rather than opening another checkout.
    awaitingVerification.current.set(order.orderId, payload);
    setStep(2);
    const tx = assertConfirmedTransaction(order, await apiFetch('/api/finance/razorpay/verify', {
      method: 'POST', body: JSON.stringify(payload),
    }));
    awaitingVerification.current.delete(order.orderId);
    confirmed.current.set(order.orderId, tx);
    setCapturedTxs([...confirmed.current.values()]);
    return tx;
  };

  const runPayment = async () => {
    if (busy.current) return;
    busy.current = true;
    setError('');
    setPhase('processing');
    setStep(0);
    try {
      for (const order of orders) {
        if (confirmed.current.has(order.orderId)) continue;
        const pending = awaitingVerification.current.get(order.orderId);
        if (pending) {
          await verify(order, pending);
          continue;
        }
        if (checkoutMode(order) === 'DEMO') {
          const paymentId = `pay_demo_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
          const { razorpaySignature } = await apiFetch('/api/finance/razorpay/simulate-signature', {
            method: 'POST', body: JSON.stringify({ orderId: order.orderId, paymentId }),
          });
          await verify(order, { razorpayOrderId: order.orderId, razorpayPaymentId: paymentId, razorpaySignature });
          continue;
        }

        if (!order.keyId || !order.orderId || !Number.isSafeInteger(order.amountPaise) || order.amountPaise <= 0) {
          throw new Error('The ERP returned an incomplete payment order.');
        }
        await loadRazorpayScript();
        setStep(1);
        await new Promise((resolve, reject) => {
          let callbackReceived = false;
          const rejectBeforeCallback = message => { if (!callbackReceived) reject(new Error(message)); };
          const rzp = new window.Razorpay({
            key: order.keyId,
            amount: order.amountPaise,
            currency: order.currency,
            name: 'KL University ERP',
            description: order.feeHead,
            order_id: order.orderId,
            prefill: { name: order.prefillName, email: order.prefillEmail },
            theme: { color: '#dc2626' },
            handler: async result => {
              if (callbackReceived) return;
              callbackReceived = true;
              // A mismatched callback also prevents an unsafe repeat payment.
              setVerificationOnly(true);
              try {
                await verify(order, providerVerificationPayload(order, result));
                setVerificationOnly(false);
                resolve();
              } catch (err) { reject(err); }
            },
            modal: {
              ondismiss: () => rejectBeforeCallback('Secure checkout was closed before a payment was confirmed.'),
            },
          });
          rzp.on('payment.failed', () => rejectBeforeCallback('Razorpay reported a failed attempt. Check the transaction status before retrying.'));
          rzp.open();
        });
      }
      setStep(3);
      setPhase('success');
      // A failed UI refresh after a successful provider verification is not a failed payment.
      if (mode !== 'TEST') {
        try { await onCompleted?.([...confirmed.current.values()], mode === 'DEMO' ? 'local demo' : 'secure Razorpay Checkout'); }
        catch { setError('Payment is confirmed, but the page could not refresh. Use the existing receipt and refresh the ledger.'); }
      }
    } catch (err) {
      setError(err.message || 'Unable to confirm the payment. Check the receipt before trying again.');
      setPhase('failed');
    } finally { busy.current = false; }
  };

  const close = async () => {
    if (busy.current) return;
    // Never mark a provider callback awaiting confirmation as failed.
    if (phase === 'checkout') {
      for (const order of orders) {
        if (!confirmed.current.has(order.orderId) && !awaitingVerification.current.has(order.orderId)) {
          await apiFetch('/api/finance/razorpay/fail', {
            method: 'POST', body: JSON.stringify({ orderId: order.orderId, reason: 'Checkout cancelled before payment' }),
          }).catch(() => null);
        }
      }
    }
    onClose();
  };
  const modeLabel = mode === 'DEMO' ? 'Local Demo' : mode === 'TEST' ? 'Razorpay Test Mode' : 'Razorpay Checkout';
  const confirmedTotal = capturedTxs.reduce((sum, tx) => sum + Number(tx.amountPaise || 0) / 100, 0);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <section role="dialog" aria-modal="true" aria-label="Razorpay ERP Payment Gateway"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-white/15 bg-[#0f1015] text-white shadow-2xl">
        <header className="bg-gradient-to-r from-red-700 to-rose-700 px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck size={26}/>
            <div><p className="text-[10px] font-bold uppercase tracking-widest">{modeLabel}</p>
              <h2 className="text-lg font-black">INR {currency(totalInr)}</h2></div>
          </div>
          {phase !== 'processing' && <button type="button" onClick={close} aria-label="Close payment gateway" className="rounded-xl p-2 hover:bg-white/15"><X size={20}/></button>}
        </header>
        <div className="p-5 space-y-4">
          {phase === 'checkout' && <>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm space-y-2">
              <p className="font-bold">{primary.prefillName}</p>
              <p className="text-slate-300">{orders.length === 1 ? primary.feeHead : `${orders.length} fee demands`}</p>
              <p className="text-xs font-mono text-slate-400 break-all">{primary.orderId}</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-sm text-slate-300">
              <p className="flex items-center gap-2 text-emerald-300 font-bold"><Lock size={15}/>{mode === 'DEMO' ? 'Local demonstration only' : 'Secure hosted checkout'}</p>
              <p className="mt-2">{mode === 'LIVE' ? 'Choose your available UPI, card, net banking or wallet method in the official Razorpay window. ERP does not collect card or UPI credentials.' : mode === 'TEST' ? 'Only use Razorpay test payment details. No money moves and no ERP fees are cleared.' : 'This simulates a payment in the isolated developer environment. Never enter actual payment details.'}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={close} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold">Cancel</button>
              <button type="button" onClick={runPayment} className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-bold">{mode === 'DEMO' ? 'Simulate demo payment' : 'Continue to Razorpay'}</button>
            </div>
          </>}
          {phase === 'processing' && <>
            <h3 className="flex gap-2 items-center font-bold"><Loader2 className="animate-spin text-red-400" size={20}/> Checking payment…</h3>
            {PROCESS_STEPS.map((label, i) => <div key={label} className="rounded-xl border border-white/10 p-3 text-sm flex justify-between">
              <span>{label}</span>{i < step ? <CheckCircle2 size={16} className="text-emerald-400"/> : i === step ? <Loader2 size={16} className="animate-spin text-red-400"/> : null}
            </div>)}
          </>}
          {capturedTxs.length > 0 && <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
            <h3 className="flex items-center gap-2 font-bold text-emerald-300"><CheckCircle2 size={19}/>{mode === 'TEST' ? 'Test payment verified' : `INR ${currency(confirmedTotal)} confirmed`}</h3>
            {mode === 'TEST' && <p className="text-xs text-slate-300">Test transactions do not clear ERP fee dues.</p>}
            {capturedTxs.map(tx => <div key={tx.id || tx.razorpayOrderId} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-xs">
              <div><p className="font-bold">{tx.feeHead}</p><p className="break-all text-slate-300">{tx.receiptNo}</p></div>
              {mode !== 'TEST' && onDownloadReceipt && <button type="button" onClick={() => onDownloadReceipt(tx)} className="rounded-lg bg-white/10 p-2 flex gap-1"><Download size={14}/> Receipt</button>}
            </div>)}
          </div>}
          {error && <div role="alert" className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200 flex gap-2"><AlertTriangle size={18} className="shrink-0"/>{error}</div>}
          {phase === 'failed' && <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={close} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold">Close</button>
            {(!verificationOnly || awaitingVerification.current.size > 0) && <button type="button" onClick={runPayment} className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold">{awaitingVerification.current.size ? 'Verify existing payment' : 'Retry remaining order'}</button>}
          </div>}
          {phase === 'success' && <div className="flex justify-end"><button type="button" onClick={close} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold">Done</button></div>}
        </div>
      </section>
    </div>
  );
}
