import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, FileSpreadsheet, Plus, Receipt, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { Can } from '../../context/RbacContext';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import FeeSummaryStrip from '../../components/finance/FeeSummaryStrip.jsx';
import RazorpayCheckoutModal from '../../components/finance/RazorpayCheckoutModal.jsx';
import StudentQuickPayCard from '../../components/finance/StudentQuickPayCard.jsx';
import StudentFeeDuesReportView from '../../components/finance/StudentFeeDuesReportView.jsx';
import PaymentTransactionsList from '../../components/finance/PaymentTransactionsList.jsx';
import { buildTermLabel } from '../../utils/academicTerm.js';

const TABS = [
  { id: 'ledger', label: 'Fee Demands & Ledger', icon: Receipt },
  { id: 'structure', label: 'My SEM Fee Structure & Dues', icon: FileSpreadsheet },
  { id: 'quickpay', label: 'Direct Quick Pay (Razorpay)', icon: CreditCard },
  { id: 'receipts', label: 'Receipts & Transactions', icon: ShieldCheck },
  { id: 'waivers', label: 'Scholarships & Waivers (W5)', icon: FileSpreadsheet },
];

const VALID_FEE_TABS = new Set(['ledger', 'structure', 'quickpay', 'receipts', 'waivers']);

const FeePaymentsPage = () => {
  const [searchParams] = useSearchParams();
  const activeHead = searchParams.get('head');
  const activeAmount = searchParams.get('amount');
  const tabParam = searchParams.get('tab');
  const verifyParam = searchParams.get('verify');

  const [rbac, setRbac] = useState(null);
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [activeTab, setActiveTab] = useState(() => {
    if (tabParam && VALID_FEE_TABS.has(tabParam)) return tabParam;
    return activeHead ? 'quickpay' : 'ledger';
  });
  const [autoVerifyKey, setAutoVerifyKey] = useState('');

  const [fees, setFees] = useState([]);
  const [feeDuesReport, setFeeDuesReport] = useState(null);
  const [statusChecks, setStatusChecks] = useState([]);
  const [quickPaySeed, setQuickPaySeed] = useState({ head: activeHead || '', amount: activeAmount || '' });
  const [waivers, setWaivers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedDemands, setSelectedDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preparingOrder, setPreparingOrder] = useState(false);
  const [checkoutOrders, setCheckoutOrders] = useState([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [configuredTerms,setConfiguredTerms]=useState([]);
  const [demandForm, setDemandForm] = useState({
    studentId: '',
    feeHead: activeHead || 'SEMESTER TUITION FEE',
    semester: '',
    amount: '',
  });
  const [waiverForm, setWaiverForm] = useState({ ledgerId: '', waiverAmount: '', reason: '' });
  const [payMethod, setPayMethod] = useState('UPI');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(()=>{
    apiFetch('/api/academic/terms').then(rows=>{
      const terms=Array.isArray(rows)?rows.filter(t=>t.state!=='ARCHIVED'&&t.state!=='DRAFT'):[];
      setConfiguredTerms(terms);
      setDemandForm(old=>({...old,semester:terms.some(t=>t.code===old.semester)?old.semester:terms[0]?.code||''}));
    }).catch(()=>setConfiguredTerms([]));
  },[]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ academicYear, semester: semesterTerm });
      const qs = `?${params.toString()}`;
      const [me, feeData, duesReport, waiverData, txData] = await Promise.all([
        apiFetch('/api/rbac/me').catch(() => null),
        apiFetch(`/api/finance/fees${qs}`).catch(() => []),
        apiFetch('/api/finance/student-fee-dues').catch(() => null),
        apiFetch('/api/finance/waivers').catch(() => []),
        apiFetch(`/api/finance/razorpay/transactions${qs}`).catch(() => []),
      ]);
      setRbac(me);
      setFees(Array.isArray(feeData) ? feeData : []);
      setFeeDuesReport(duesReport);
      setWaivers(Array.isArray(waiverData) ? waiverData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load fee ledger.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    if (tabParam && VALID_FEE_TABS.has(tabParam)) {
      setActiveTab(tabParam);
    } else if (activeHead) {
      setActiveTab('quickpay');
    }
    if (activeHead) {
      setDemandForm((f) => ({ ...f, feeHead: activeHead }));
    }
    load();
  }, [activeHead, tabParam, load]);

  useEffect(() => {
    const key = `${tabParam || ''}:${verifyParam || ''}`;
    if (tabParam === 'receipts' && verifyParam === '1' && autoVerifyKey !== key) {
      setAutoVerifyKey(key);
      handleVerifyOnlineStatus();
    }
  }, [tabParam, verifyParam, autoVerifyKey]);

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
    if (!demandIds || demandIds.length === 0) return;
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

  const handleQuickPay = async ({ feeHead, amount, semester }) => {
    setMessage('');
    setError('');
    setPreparingOrder(true);
    try {
      const order = await apiFetch('/api/finance/razorpay/quick-order', {
        method: 'POST',
        body: JSON.stringify({ feeHead, amount, semester }),
      });
      setCheckoutOrders([order]);
      setCheckoutOpen(true);
    } catch (err) {
      setError(err.message || 'Unable to initiate Razorpay quick order.');
    } finally {
      setPreparingOrder(false);
    }
  };

  const handlePlaceKlerpOrder = async (payload) => {
    setMessage('');
    setError('');
    setPreparingOrder(true);
    try {
      const placed = await apiFetch('/api/finance/razorpay/place-order', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (placed?.order) {
        setCheckoutOrders([placed.order]);
        setCheckoutOpen(true);
      }
    } catch (err) {
      setError(err.message || 'Unable to place KL ERP fee order.');
    } finally {
      setPreparingOrder(false);
    }
  };

  const handleVerifyOnlineStatus = async () => {
    setError('');
    try {
      const list = await apiFetch('/api/finance/razorpay/verify-status');
      setStatusChecks(Array.isArray(list) ? list : []);
      setMessage(`Verified ${Array.isArray(list) ? list.length : 0} payment order status record(s) against ERP ledger.`);
    } catch (err) {
      setError(err.message || 'Unable to verify payment status.');
    }
  };

  const handleCheckoutCompleted = async (results, instrument) => {
    const lastReceipt = results[results.length - 1]?.receiptNo || '';
    setSelectedDemands([]);
    setMessage(`Razorpay payment captured via ${instrument}. Receipt: ${lastReceipt} (Fee Ledger & Faculty Verification synced).`);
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
      `Year / Sem      : ${tx.semester || '2026-27 ODD'}`,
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
          semester: demandForm.semester,
          amount: Number(demandForm.amount),
        }),
      });
      setMessage(`Fee demand raised for ${demandForm.studentId} (${demandForm.semester}).`);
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

  const selectedDueTotal = fees
    .filter((f) => selectedDemands.includes(f.id))
    .reduce((sum, f) => sum + Math.max(0, Number(f.amount || 0) - Number(f.paidAmount || 0)), 0);

  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Finance, Razorpay & Accounts"
        title="Fees &"
        accent="Payments."
        subtitle={`Semester fee demands, Razorpay instant payment, official GST receipts, and scholarship waivers · ${termLabel}`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedDemands.length > 0 && canPay && (
              <button
                type="button"
                disabled={preparingOrder}
                onClick={() => handleRazorpayPay(selectedDemands)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-red-600/30 disabled:opacity-50"
              >
                <CreditCard size={14} />
                Pay Selected ({selectedDemands.length} · INR {selectedDueTotal.toLocaleString('en-IN')})
              </button>
            )}
            <button
              type="button"
              onClick={load}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        }
      />

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      <FeeSummaryStrip
        fees={fees}
        transactionsCount={transactions.length}
        payMethod={payMethod}
        onChangePayMethod={setPayMethod}
        canPay={canPay}
        preparingOrder={preparingOrder}
        onPayAllDue={handleRazorpayPay}
        termLabel={termLabel}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {message}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.filter(tab=>role && (isStudent?tab.id!=='quickpay'||canPay:tab.id!=='structure'&&tab.id!=='quickpay')).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition ${
                active
                  ? 'bg-red-600 text-white'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'ledger' && (
        <div className="space-y-5">
          {canCreateDemand && (
            <Can module="FEES" action="CREATE">
              <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
                <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white">
                  <Plus size={14} className="text-red-500" /> Raise Semester Fee Demand
                </h2>
                <form onSubmit={handleCreateDemand} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <input type="text" required placeholder="Student ID (e.g. 26000010001)" value={demandForm.studentId} onChange={(e) => setDemandForm({ ...demandForm, studentId: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white" />
                  <input type="text" required placeholder="Fee Head" value={demandForm.feeHead} onChange={(e) => setDemandForm({ ...demandForm, feeHead: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white" />
                  <select aria-label="Fee demand academic term" required value={demandForm.semester} onChange={(e) => setDemandForm({ ...demandForm, semester: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white">
                    <option value="">Select configured term</option>
                    {configuredTerms.map(t=><option key={t.code} value={t.code}>{t.code}</option>)}
                  </select>
                  <input type="number" required min="1" placeholder="Amount (INR)" value={demandForm.amount} onChange={(e) => setDemandForm({ ...demandForm, amount: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white" />
                  <button type="submit" disabled={!demandForm.semester} className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white disabled:opacity-40">
                    Raise Demand
                  </button>
                </form>
              </Card>
            </Can>
          )}

          <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-white">
                Fee Demands &amp; Balances ({fees.length})
              </h2>
              <span className="text-xs text-slate-400">{termLabel}</span>
            </div>

            {loading ? (
              <p className="p-6 text-sm text-slate-400">Loading fee ledger...</p>
            ) : fees.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">No fee records found for {termLabel}.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {fees.map((f) => {
                  const total = Number(f.amount || 0);
                  const paid = Number(f.paidAmount || 0);
                  const due = Math.max(0, total - paid);
                  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
                  const sameCollector = f.collectedBy && rbac?.username && f.collectedBy.toLowerCase() === rbac.username.toLowerCase();

                  return (
                    <div key={f.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02]">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        {due > 0 && canPay && (
                          <input
                            type="checkbox"
                            aria-label={`Select demand ${f.feeHead}`}
                            checked={selectedDemands.includes(f.id)}
                            onChange={() => toggleDemand(f.id)}
                            className="mt-1 h-4 w-4 rounded border-white/20 bg-black/50 accent-red-600"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-white">{f.feeHead}</span>
                            <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                              {f.semester || '2026-27 ODD'}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                              f.status === 'PAID' || f.status === 'WAIVED'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : f.status === 'REFUNDED'
                                  ? 'bg-sky-500/15 text-sky-300'
                                  : 'bg-amber-500/15 text-amber-300'
                            }`}>
                              {f.status}
                            </span>
                            {f.receiptNo && <span className="font-mono text-[11px] text-slate-400">#{f.receiptNo}</span>}
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                            <span>Student: <strong className="text-slate-200">{f.studentId}</strong></span>
                            <span>Assessed: <strong className="text-white">INR {total.toLocaleString('en-IN')}</strong></span>
                            <span>Paid: <strong className="text-emerald-300">INR {paid.toLocaleString('en-IN')}</strong></span>
                            <span>Due: <strong className={due > 0 ? 'text-amber-300' : 'text-emerald-300'}>INR {due.toLocaleString('en-IN')}</strong></span>
                          </div>

                          <div className="h-1.5 w-full max-w-md rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${due === 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {due > 0 && canPay && (
                          <button
                            type="button"
                            disabled={preparingOrder}
                            onClick={() => handleRazorpayPay([f.id])}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
                          >
                            <CreditCard size={13} /> Pay INR {due.toLocaleString('en-IN')}
                          </button>
                        )}
                        {paid > 0 && canApproveWaiverOrRefund && (
                          <Can
                            module="FEES"
                            action="APPROVE"
                            sodBlockedReason={sameCollector ? 'Segregation of Duties: Collector cannot approve own refund.' : ''}
                          >
                            <button
                              type="button"
                              onClick={() => handleDirectRefund(f.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-[11px] font-bold text-amber-300"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Refund (W6)
                            </button>
                          </Can>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'structure' && (
        <StudentFeeDuesReportView
          report={feeDuesReport}
          loading={loading && !feeDuesReport}
          onSelectPayCategory={(headCode, dueAmt) => {
            setQuickPaySeed({ head: headCode, amount: String(dueAmt) });
            if (isStudent && canPay) setActiveTab('quickpay');
          }}
        />
      )}

      {activeTab === 'quickpay' && isStudent && canPay && (
        <StudentQuickPayCard
          initialHead={quickPaySeed.head || activeHead}
          initialAmount={quickPaySeed.amount || activeAmount}
          loading={preparingOrder}
          onPlaceKlerpOrder={handlePlaceKlerpOrder}
          onStartQuickPay={handleQuickPay}
        />
      )}

      {activeTab === 'receipts' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleVerifyOnlineStatus}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-2 text-xs font-black uppercase tracking-wider text-sky-300"
            >
              <ShieldCheck size={14} /> Verify Fee Payment Status Online
            </button>
          </div>
          {statusChecks.length > 0 && (
            <Card className="border-white/10 bg-white/[0.03] p-4 space-y-2">
              <p className="text-[11px] font-black uppercase tracking-widest text-sky-300">
                Online Payment &amp; ERP Ledger Sync Status ({statusChecks.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {statusChecks.map((st) => (
                  <div key={st.receiptNo || st.razorpayOrderId} className="rounded-xl border border-white/10 bg-black/30 p-3 flex items-center justify-between gap-2">
                    <div>
                      <strong className="text-white">{st.feeHead}</strong>
                      <p className="font-mono text-[11px] text-slate-400">{st.razorpayOrderId} · {st.receiptNo}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                      st.erpSynced ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                    }`}>
                      {st.gatewayStatus} · {st.erpLedgerStatus}
                    </span>
                    <RecordDetails title={st.feeHead || 'Payment status'} compact fields={[{label:'Fee head',value:st.feeHead},{label:'Order ID',value:st.razorpayOrderId},{label:'Receipt',value:st.receiptNo},{label:'Gateway status',value:st.gatewayStatus},{label:'ERP ledger status',value:st.erpLedgerStatus},{label:'Ledger synchronized',value:st.erpSynced?'Yes':'No'}]}/>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {transactions.length > 0 ? (
            <PaymentTransactionsList
              transactions={transactions}
              currentUsername={rbac?.username}
              canApproveRefund={canApproveWaiverOrRefund}
              onDownloadReceipt={downloadGstReceipt}
              onRefundTransaction={handleRazorpayRefund}
            />
          ) : (
            <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-sm text-slate-400">
              No Razorpay payment transactions or receipts found for {termLabel}.
            </Card>
          )}
        </div>
      )}

      {activeTab === 'waivers' && (
        <div className="space-y-4">
          {isStudent && fees.length > 0 && !isSuspended && (
            <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
              <h2 className="text-xs font-black uppercase tracking-widest text-white">
                Request Scholarship / Fee Concession (W5)
              </h2>
              <form onSubmit={handleApplyWaiver} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select required value={waiverForm.ledgerId} onChange={(e) => setWaiverForm({ ...waiverForm, ledgerId: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white">
                  <option value="">Select Fee Ledger</option>
                  {fees.map((f) => <option key={f.id} value={f.id}>#{f.id} · {f.feeHead} ({f.semester || '2026-27 ODD'} · INR {f.amount})</option>)}
                </select>
                <input type="number" required min="1" placeholder="Waiver Amount" value={waiverForm.waiverAmount} onChange={(e) => setWaiverForm({ ...waiverForm, waiverAmount: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white" />
                <input type="text" required placeholder="Scholarship / Concession Reason" value={waiverForm.reason} onChange={(e) => setWaiverForm({ ...waiverForm, reason: e.target.value })} className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white" />
                <button type="submit" className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase text-white">Submit Waiver (W5)</button>
              </form>
            </Card>
          )}

          <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              Fee Waiver Requests ({waivers.length})
            </h2>
            {waivers.length === 0 ? (
              <p className="text-xs text-slate-400">No waiver requests recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {waivers.map((w) => (
                  <div key={w.id} className="rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-white">{w.studentId}</strong> · INR {w.waiverAmount} — {w.reason}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-amber-400">{w.status}</span>
                      {canApproveWaiverOrRefund && w.status === 'PENDING' && (
                        <Can module="FEES" action="APPROVE">
                          <>
                            <button type="button" onClick={() => handleWaiverAction(w.id, true)} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-white font-semibold">Approve</button>
                            <button type="button" onClick={() => handleWaiverAction(w.id, false)} className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-white font-semibold">Reject</button>
                          </>
                        </Can>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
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
