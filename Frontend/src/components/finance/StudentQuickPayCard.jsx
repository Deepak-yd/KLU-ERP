import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CreditCard, Info, Lock, ShieldCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const FALLBACK_FEE_HEADS = [
  { code: 'HOSTEL', klerpLabel: 'PAY - HOSTEL', normalizedHead: 'HOSTEL FEE' },
  { code: 'TUITION', klerpLabel: 'PAY - TUITION FEE', normalizedHead: 'SEMESTER TUITION FEE' },
  { code: 'END_SEM_EXAM', klerpLabel: 'PAY - END SEM EXAM FEE', normalizedHead: 'END SEM EXAM FEE' },
  { code: 'EXAM_CERTIFICATES', klerpLabel: 'PAY - EXAM SECTION - CERTIFICATES', normalizedHead: 'EXAM SECTION - CERTIFICATES' },
  { code: 'RE_REGISTRATION', klerpLabel: 'PAY - RE REGISTRATION FEE', normalizedHead: 'RE REGISTRATION FEE' },
  { code: 'OTHER_FEES', klerpLabel: 'PAY - OTHER FEES', normalizedHead: 'OTHER FEES' },
];

const DEFAULT_YEARS = ['2025-2026', '2026-2027', '2027-2028'];
const DEFAULT_TERMS = ['Odd Sem', 'Even Sem', 'Summer Term'];

const StudentQuickPayCard = ({
  initialHead,
  initialAmount,
  onStartQuickPay,
  onPlaceKlerpOrder,
  loading,
}) => {
  const [feeHeads, setFeeHeads] = useState(FALLBACK_FEE_HEADS);
  const [feeHead, setFeeHead] = useState(initialHead || 'TUITION');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [studyYear, setStudyYear] = useState(3);
  const [semester, setSemester] = useState('Odd Sem');
  const [options, setOptions] = useState(null);
  const [childId, setChildId] = useState('');
  const [childQuote, setChildQuote] = useState(null);
  const [bankCode, setBankCode] = useState('RAZORPAY');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState(initialAmount || '');

  useEffect(() => {
    apiFetch('/api/finance/fee-heads')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setFeeHeads(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialHead) setFeeHead(initialHead);
    if (initialAmount != null && initialAmount !== '') setAmount(String(initialAmount));
  }, [initialHead, initialAmount]);

  useEffect(() => {
    let active = true;
    apiFetch(`/api/finance/payment-options?feeHead=${encodeURIComponent(feeHead || 'HOSTEL')}`)
      .then((res) => {
        if (!active || !res) return;
        setOptions(res);
        if (!email && res.defaultEmail) setEmail(res.defaultEmail);
        if (!phone && res.defaultPhone) setPhone(res.defaultPhone);
        if (res.defaultStudyYear) setStudyYear(res.defaultStudyYear);
        const list = Array.isArray(res.childItems) ? res.childItems : [];
        if (list.length > 0) {
          setChildId(String(list[0].childId));
        } else {
          setChildId('');
          setChildQuote(null);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [feeHead]);

  useEffect(() => {
    if (!childId) {
      setChildQuote(null);
      return;
    }
    let active = true;
    apiFetch(`/api/finance/payment-options/child-amount?childId=${encodeURIComponent(childId)}&semester=${encodeURIComponent(semester)}`)
      .then((quote) => {
        if (!active || !quote) return;
        setChildQuote(quote);
        if (quote.isVariable === false && quote.amount > 0) {
          setAmount(String(quote.amount));
        } else if ((initialAmount == null || initialAmount === '') && quote.amount > 0) {
          setAmount(String(quote.amount));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [childId, semester]);

  const headOptions = useMemo(() => {
    const exists = feeHeads.some(
      (h) => h.code === feeHead || h.normalizedHead === feeHead || h.klerpLabel === feeHead
    );
    if (!feeHead || exists) return feeHeads;
    return [{ code: feeHead, klerpLabel: feeHead, normalizedHead: feeHead }, ...feeHeads];
  }, [feeHeads, feeHead]);

  const academicYears = options?.academicYears?.length ? options.academicYears : DEFAULT_YEARS;
  const semesters = options?.semesters?.length ? options.semesters : DEFAULT_TERMS;
  const childItems = options?.childItems || [];
  const banks = options?.banks || [{ bankCode: 'RAZORPAY', bankName: 'Razorpay Checkout' }];
  const steps = options?.steps || [];
  const isFixedAmount = childQuote && childQuote.isVariable === false;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = isFixedAmount ? Number(childQuote.amount) : Number(amount);
    if (!numericAmount || numericAmount <= 0) return;

    if (onPlaceKlerpOrder) {
      onPlaceKlerpOrder({
        feeHead,
        childId: childId ? Number(childId) : null,
        academicYear,
        studyYear: Number(studyYear),
        semester,
        email,
        phone,
        currency: 'INR',
        amount: numericAmount,
        bankCode,
      });
      return;
    }
    const shortYr = academicYear.length >= 9 ? `${academicYear.slice(0, 4)}-${academicYear.slice(7, 9)}` : academicYear;
    const termCode = semester.toUpperCase().includes('EVEN') ? 'EVEN' : semester.toUpperCase().includes('SUMMER') ? 'SUMMER' : 'ODD';
    onStartQuickPay?.({ feeHead, amount: numericAmount, semester: `${shortYr} ${termCode}` });
  };

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <CreditCard size={16} className="text-red-500" aria-hidden="true" />
            <span>KL ERP Fee Payment Order (Razorpay)</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Select a fee category, child item, academic year, and preferred bank/gateway to place an instant INR order.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-300">
          {['1. Order', '2. Checkout', '3. HMAC Verify', '4. ERP Sync'].map((step, i) => (
            <span key={step} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1">
              <span>{step}</span>
              {i < 3 && <ArrowRight size={10} className="text-red-400" />}
            </span>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <label className="block lg:col-span-2">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Fee Category ({headOptions.length} Heads)
          </span>
          <select
            value={feeHead}
            onChange={(e) => setFeeHead(e.target.value)}
            aria-label="Select fee head"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {headOptions.map((h) => (
              <option key={h.code} value={h.code} className="bg-[#101015]">
                {h.klerpLabel || h.normalizedHead}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Payment For (Child Item)
          </span>
          <select
            value={childId}
            onChange={(e) => setChildId(e.target.value)}
            aria-label="Select child payment item"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {childItems.length === 0 ? (
              <option value="" className="bg-[#101015]">Standard Category Payment</option>
            ) : childItems.map((c) => (
              <option key={c.childId} value={c.childId} className="bg-[#101015]">
                {c.label} {c.variableAmount ? '(Variable)' : `(Fixed INR ${c.fixedAmount})`}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Academic Year
          </span>
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            aria-label="Select academic year"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {academicYears.map((yr) => (
              <option key={yr} value={yr} className="bg-[#101015]">{yr}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Study Year
          </span>
          <select
            value={studyYear}
            onChange={(e) => setStudyYear(Number(e.target.value))}
            aria-label="Select study year"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {(options?.studyYears || [1, 2, 3, 4]).map((yr) => (
              <option key={yr} value={yr} className="bg-[#101015]">Year {yr}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Semester
          </span>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            aria-label="Select payment semester"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {semesters.map((sem) => (
              <option key={sem} value={sem} className="bg-[#101015]">{sem}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Preferred Bank / Gateway
          </span>
          <select
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            aria-label="Select bank or payment gateway"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {banks.map((b) => (
              <option key={b.bankCode} value={b.bankCode} className="bg-[#101015]">{b.bankName}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Receipt Email
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@klu.edu.in"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
            Phone Number
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile"
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
            <span>Amount (INR)</span>
            {isFixedAmount && <Lock size={11} className="text-sky-400" />}
          </span>
          <input
            type="number"
            required
            min="1"
            step="1"
            readOnly={Boolean(isFixedAmount)}
            placeholder="e.g. 15000"
            aria-label="Payment amount in INR"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`w-full rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500 ${
              isFixedAmount ? 'bg-white/10 text-sky-200 cursor-not-allowed' : 'bg-black/50'
            }`}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors disabled:opacity-50"
        >
          <ShieldCheck size={14} />
          <span>{loading ? 'Placing Order...' : 'Place Order'}</span>
        </button>
      </form>

      {(childQuote?.note || steps.length > 0) && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 text-[11px] text-slate-300 space-y-1.5">
          {childQuote?.note && (
            <p className="flex items-center gap-1.5 font-bold text-sky-300">
              <Info size={13} /> {childQuote.note}
            </p>
          )}
          {steps.map((s) => (
            <p key={s} className="text-slate-300">{s}</p>
          ))}
        </div>
      )}
    </Card>
  );
};

export default StudentQuickPayCard;
