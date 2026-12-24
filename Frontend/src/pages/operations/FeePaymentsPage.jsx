import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Receipt, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { SmartDataGrid } from '../../components/erp/SmartDataGrid';
import { Can } from '../../context/RbacContext';
import RazorpayCheckoutModal from '../../components/finance/RazorpayCheckoutModal.jsx';
import StudentQuickPayCard from '../../components/finance/StudentQuickPayCard.jsx';
import PaymentTransactionsList from '../../components/finance/PaymentTransactionsList.jsx';

const FeePaymentsPage = () => {
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab');
  const activeHead = searchParams.get('head');
  const activeAmount = searchParams.get('amount');

  const [rbac, setRbac] = useState(null);
  const [fees, setFees] = useState([]);
  const [waivers, setWaivers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedDemands, setSelectedDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preparingOrder, setPreparingOrder] = useState(false);
  const [checkoutOrders, setCheckoutOrders] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [demandForm, setDemandForm] = useState({ studentId: '', feeHead: activeHead || 'TUITION FEE', amount: '' });
  const [waiverForm, setWaiverForm] = useState({ ledgerId: '', waiverAmount: '', reason: '' });
  const [payMethod, setPayMethod] = useState('UPI');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [me, feeData, waiverData, txData] = await Promise.all([
        apiFetch('/api/rbac/me').catch(() => null),
        apiFetch('/api/finance/fees').catch(() => []),
        apiFetch('/api/finance/waivers').catch(() => []),
        apiFetch('/api/finance/razorpay/transactions').catch(() => []),
      ]);
      setRbac(me);
      setFees(Array.isArray(feeData) ? feeData : []);
      setWaivers(Array.isArray(waiverData) ? waiverData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err) {
      setError(err.message || 'Unable to load fee ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeHead) setDemandForm((f) => ({ ...f, feeHead: activeHead }));
    load();
  }, [activeTab, activeHead]);

  const role = rbac?.role;
  const isSuspended = Boolean(rbac?.suspended);
  const feeActions = rbac?.permissions?.FEES?.actions || [];
  const canCreateDemand = (feeActions.includes('CREATE') || role === 'ADMIN') && !isSuspended;
  const canApproveWaiverOrRefund = (feeActions.includes('APPROVE') || role === 'ADMIN') && !isSuspended;
  const canPay = (feeActions.includes('CREATE') || role === 'STUDENT' || role === 'ADMIN') && !isSuspended;
  const isStudent = role === 'STUDENT';

  const toggleDemand = (id) => {
    setSelectedDemands((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleRazorpayPay = async (demandIds) => {
    setMessage('');
    setError('');
    setPreparingOrder(true);
    try {
      const createdOrders = [];
      for (const id of demandIds) {
        const order = await apiFetch('/api/finance/razorpay/create-order', {
          method: 'POST',
          body: JSON.stringify({ demandId: id }),
        });
        createdOrders.push(order);
      }
      setCheckoutOrders(createdOrders);
      setCheckoutOpen(true);
    } catch (err) {
      setError(err.message || 'Unable to start Razorpay checkout.');
    } finally {
      setPreparingOrder(false);
    }
  };

  const handleQuickPay = async ({ feeHead, amount }) => {
    setMessage('');
    setError('');
    setPreparingOrder(true);
    try {
      const order = await apiFetch('/api/finance/razorpay/quick-order', {
        method: 'POST',
        body: JSON.stringify({ feeHead, amount }),
      });
      setCheckoutOrders([order]);
      setCheckoutOpen(true);
    } catch (err) {
      setError(err.message || 'Unable to initiate Razorpay quick order.');
    } finally {
      setPreparingOrder(false);
    }
  };

  const handleCheckoutCompleted = async (results, instrument) => {
    const lastReceipt = results[results.length - 1]?.receiptNo || '';
    setSelectedDemands([]);
    setMessage(`Razorpay payment captured via ${instrument}. Receipt: ${lastReceipt} (Hall Ticket & Accounts No-Due synced).`);
    await load();
  };

  const handleRazorpayRefund = async (transactionId) => {
    setMessage('');
    setError('');
    try {
      const tx = await apiFetch('/api/finance/razorpay/refund', {
        method: 'POST',
        body: JSON.stringify({ transactionId, reason: 'Approved Caution / Fee Refund (W6)' }),
      });
      setMessage(`Razorpay refund ${tx.refundId} processed for transaction #${transactionId} (W6).`);
      await load();
    } catch (err) {
      setError(err.message || 'Refund blocked.');
    }
  };

  const handleDirectRefund = async (ledgerId) => {
    setMessage('');
    setError('');
    try {
      await apiFetch(`/api/finance/fees/${ledgerId}/refund`, { method: 'POST' });
      setMessage(`Refund processed for ledger #${ledgerId} (W6).`);
      await load();
    } catch (err) {
      setError(err.message || 'Refund blocked.');
    }
  };

  const downloadGstReceipt = (tx) => {
    const content = [
      'KL UNIVERSITY ERP - OFFICIAL GST FEE RECEIPT',
      '============================================',
      `Receipt No      : ${tx.receiptNo}`,
      `Student ID      : ${tx.studentUsername}`,
      `Fee Head        : ${tx.feeHead}`,
      `Razorpay Order  : ${tx.razorpayOrderId}`,
      `Razorpay Pay ID : ${tx.razorpayPaymentId}`,
      `Amount Paid     : INR ${(tx.amountPaise / 100).toFixed(2)}`,
      `Status          : ${tx.status}`,
      'GSTIN           : 37AAACK1234F1Z5 (Exempted Educational Services)',
      `Timestamp       : ${tx.updatedAt}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tx.receiptNo}-GST-Receipt.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateDemand = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await apiFetch('/api/finance/fees/demand', {
        method: 'POST',
        body: JSON.stringify({
          studentId: demandForm.studentId.trim(),
          feeHead: demandForm.feeHead,
          amount: Number(demandForm.amount),
        }),
      });
      setMessage(`Fee demand raised for ${demandForm.studentId}.`);
      setDemandForm({ ...demandForm, studentId: '', amount: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to create fee demand.');
    }
  };

  const handleApplyWaiver = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await apiFetch('/api/finance/waivers', {
        method: 'POST',
        body: JSON.stringify({
          ledgerId: Number(waiverForm.ledgerId),
          waiverAmount: Number(waiverForm.waiverAmount),
          reason: waiverForm.reason,
        }),
      });
      setMessage('Fee waiver request submitted (W5).');
      setWaiverForm({ ledgerId: '', waiverAmount: '', reason: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to submit waiver.');
    }
  };

  const handleWaiverAction = async (id, approve) => {
    setError('');
    try {
      await apiFetch(`/api/finance/waivers/${id}/${approve ? 'approve' : 'reject'}`, { method: 'POST' });
      setMessage(`Waiver #${id} ${approve ? 'approved' : 'rejected'}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Waiver action blocked.');
    }
  };

  const ledgerColumns = [
    {
      key: '_select',
      label: 'Select',
      render: (f) => {
        const due = Math.max(0, (f.amount || 0) - (f.paidAmount || 0));
        return due > 0 && canPay ? (
          <input
            type="checkbox"
            checked={selectedDemands.includes(f.id)}
            onChange={() => toggleDemand(f.id)}
            className="h-4 w-4 rounded border-white/20 bg-black/50 accent-red-600"
          />
        ) : (
          <span className="text-xs text-slate-600">—</span>
        );
      },
    },
    { key: 'studentId', label: 'Student ID', sortable: true },
    { key: 'feeHead', label: 'Fee Head', sortable: true },
    { key: 'amount', label: 'Total', sortable: true },
    { key: 'paidAmount', label: 'Paid', sortable: true },
    {
      key: 'status',
      label: 'Status / Receipt',
      sortable: true,
      render: (f) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-white">
          <Receipt className="w-3.5 h-3.5 text-slate-400" />
          {f.status}{f.receiptNo ? ` · ${f.receiptNo}` : ''}
        </span>
      ),
    },
    {
      key: '_actions',
      label: 'Actions',
      render: (f) => {
        const due = Math.max(0, (f.amount || 0) - (f.paidAmount || 0));
        const sameCollector = f.collectedBy && rbac?.username && f.collectedBy.toLowerCase() === rbac.username.toLowerCase();
        return (
          <div className="flex items-center gap-2">
            {due > 0 && canPay && (
              <button
                type="button"
                disabled={preparingOrder}
                onClick={() => handleRazorpayPay([f.id])}
                className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
              >
                Pay ₹{due} (Razorpay)
              </button>
            )}
            {f.paidAmount > 0 && canApproveWaiverOrRefund && (
              <Can
                module="FEES"
                action="APPROVE"
                sodBlockedReason={sameCollector ? 'Segregation of Duties: Collector cannot approve own refund.' : ''}
              >
                <button
                  type="button"
                  onClick={() => handleDirectRefund(f.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  <RotateCcw className="w-3 h-3" />
                  Refund (W6)
                </button>
              </Can>
            )}
          </div>
        );
      },
    },
  ];

  const title = activeHead ? `PAY - ${activeHead}` : (activeTab || 'Fee Payments');

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Finance, Razorpay &amp; Accounts (W5 / W6)</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{title}</h1>
          <p className="text-sm text-slate-400">Interactive Razorpay Checkout, Step-by-Step Verification, GST Receipts, Waivers (W5) &amp; Refunds (W6).</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {selectedDemands.length > 0 && canPay && (
            <button
              type="button"
              disabled={preparingOrder}
              onClick={() => handleRazorpayPay(selectedDemands)}
              className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-red-600/30 disabled:opacity-50"
            >
              Pay {selectedDemands.length} Selected via Razorpay
            </button>
          )}
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
            <CreditCard className="w-4 h-4 text-red-500" />
            <span className="text-slate-400">Preferred Method:</span>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="bg-transparent text-white font-bold outline-none rounded-lg px-2 py-1">
              <option value="UPI" className="bg-slate-900 text-white">Razorpay UPI / QR</option>
              <option value="CARD" className="bg-slate-900 text-white">Credit / Debit Card</option>
              <option value="NETBANKING" className="bg-slate-900 text-white">NetBanking</option>
              <option value="WALLET" className="bg-slate-900 text-white">Wallets</option>
            </select>
          </div>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      {isStudent && canPay && (
        <StudentQuickPayCard
          initialHead={activeHead}
          initialAmount={activeAmount}
          loading={preparingOrder}
          onStartQuickPay={handleQuickPay}
        />
      )}

      {canCreateDemand && (
        <Can module="FEES" action="CREATE">
          <form onSubmit={handleCreateDemand} className="liquid-glass-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" required placeholder="Student ID (e.g. 2400031114)" value={demandForm.studentId} onChange={(e) => setDemandForm({ ...demandForm, studentId: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
            <input type="text" required placeholder="Fee Head" value={demandForm.feeHead} onChange={(e) => setDemandForm({ ...demandForm, feeHead: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
            <input type="number" required min="1" placeholder="Amount (INR)" value={demandForm.amount} onChange={(e) => setDemandForm({ ...demandForm, amount: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
            <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">Raise Fee Demand</button>
          </form>
        </Can>
      )}

      <SmartDataGrid
        title="Fee Ledger & Receipts"
        columns={ledgerColumns}
        rows={fees}
        loading={loading}
        filterOptions={['DUE', 'PARTIAL', 'PAID', 'WAIVED', 'REFUNDED']}
        filterField="status"
        exportFilename="fee-ledger.csv"
      />

      <PaymentTransactionsList
        transactions={transactions}
        currentUsername={rbac?.username}
        canApproveRefund={canApproveWaiverOrRefund}
        onDownloadReceipt={downloadGstReceipt}
        onRefundTransaction={handleRazorpayRefund}
      />

      {isStudent && fees.length > 0 && !isSuspended && (
        <form onSubmit={handleApplyWaiver} className="liquid-glass-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select required value={waiverForm.ledgerId} onChange={(e) => setWaiverForm({ ...waiverForm, ledgerId: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white">
            <option value="">Select Fee Ledger for W5 Waiver</option>
            {fees.map((f) => <option key={f.id} value={f.id}>#{f.id} · {f.feeHead} ({f.amount})</option>)}
          </select>
          <input type="number" required min="1" placeholder="Waiver Amount" value={waiverForm.waiverAmount} onChange={(e) => setWaiverForm({ ...waiverForm, waiverAmount: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <input type="text" required placeholder="Scholarship / Concession Reason" value={waiverForm.reason} onChange={(e) => setWaiverForm({ ...waiverForm, reason: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">Apply Waiver (W5)</button>
        </form>
      )}

      {waivers.length > 0 && (
        <div className="liquid-glass-card p-5 space-y-2">
          <div className="text-sm font-bold text-white">Fee Waiver Requests (W5)</div>
          {waivers.map((w) => (
            <div key={w.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-white">{w.studentId}</strong> · INR {w.waiverAmount} — {w.reason}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-400">{w.status}</span>
                {canApproveWaiverOrRefund && w.status === 'PENDING' && (
                  <Can module="FEES" action="APPROVE">
                    <>
                      <button type="button" onClick={() => handleWaiverAction(w.id, true)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">Approve</button>
                      <button type="button" onClick={() => handleWaiverAction(w.id, false)} className="rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold">Reject</button>
                    </>
                  </Can>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <RazorpayCheckoutModal
        open={checkoutOpen}
        orders={checkoutOrders}
        initialMethod={payMethod}
        onClose={() => {
          setCheckoutOpen(false);
          load();
        }}
        onCompleted={handleCheckoutCompleted}
        onDownloadReceipt={downloadGstReceipt}
      />
    </div>
  );
};

export default FeePaymentsPage;
