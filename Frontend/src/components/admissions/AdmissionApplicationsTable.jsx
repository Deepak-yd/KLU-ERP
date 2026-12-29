import React, { useMemo, useState } from 'react';
import { CreditCard, KeyRound, Search } from 'lucide-react';
import Card from '../ui/Card.jsx';

const ADMISSION_TYPE_BADGES = {
  JEE: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  '12TH': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  ENTRANCE_TEST: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  MANAGEMENT: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

const AdmissionApplicationsTable = ({
  applications = [],
  loading,
  canEdit,
  busyAppId,
  onResumePayment,
  onRegenerateCode,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (typeFilter !== 'ALL' && a.admissionType !== typeFilter) return false;
      if (!q) return true;
      return [
        a.enrolledStudentId,
        a.applicantName,
        a.email,
        a.phone,
        a.department,
        a.admissionType,
        a.receiptNo,
      ].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [applications, query, typeFilter]);

  return (
    <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 p-5">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest text-white">
            Registered Students &amp; University ID Ledger ({filtered.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            First-come University Register IDs, ₹15,000 Razorpay registration receipts, and onboarding status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'JEE', '12TH', 'ENTRANCE_TEST', 'MANAGEMENT'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  typeFilter === type
                    ? 'bg-red-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <label className="relative block min-w-[220px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, name, email, receipt..."
              className="w-full rounded-xl border border-white/15 bg-black/40 py-2 pl-9 pr-3 text-xs font-semibold text-white outline-none focus:border-red-500"
            />
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-4 py-3.5">University ID</th>
              <th className="px-4 py-3.5">Student &amp; Contact</th>
              <th className="px-4 py-3.5">Dept &amp; Type</th>
              <th className="px-4 py-3.5">10th / 12th Marks</th>
              <th className="px-4 py-3.5">Registration Fee (₹15k)</th>
              <th className="px-4 py-3.5">Self-Onboarding Status</th>
              <th className="px-4 py-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-4 py-10 text-center text-slate-400">
                  Loading admission records...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-10 text-center text-slate-400">
                  No student admissions match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5 font-mono font-black text-red-400">
                    {a.enrolledStudentId || `APP-${a.id}`}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-white">{a.applicantName}</p>
                    <p className="text-[11px] text-slate-400">{a.email}</p>
                    {a.phone && <p className="text-[11px] text-slate-500">{a.phone}</p>}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-200">{a.department} ({a.admissionYear})</p>
                    {a.admissionType && (
                      <span
                        className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-black uppercase ${
                          ADMISSION_TYPE_BADGES[a.admissionType] || 'bg-white/5 text-slate-300 border-white/10'
                        }`}
                      >
                        {a.admissionType}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-slate-300">
                    <p>10th: <strong className="text-white">{a.tenthMarks || '—'}</strong></p>
                    <p>12th: <strong className="text-white">{a.twelfthMarks || '—'}</strong></p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                        a.paymentStatus === 'PAID'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {a.paymentStatus === 'PAID' ? '₹15,000 PAID' : a.paymentStatus || a.status}
                    </span>
                    {a.receiptNo && <p className="mt-1 font-mono text-[10px] text-slate-400">{a.receiptNo}</p>}
                  </td>
                  <td className="px-4 py-3.5">
                    {a.onboardingCompleted ? (
                      <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300">
                        Completed
                      </span>
                    ) : a.enrolledStudentId ? (
                      <div>
                        <span className="inline-block rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-sky-300">
                          {a.hasActiveVerificationCode ? 'Awaiting Student' : 'Code Expired'}
                        </span>
                        {a.verificationCodeHint && (
                          <p className="mt-1 font-mono text-[10px] text-slate-400">{a.verificationCodeHint}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-500">ID Pending Payment</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!a.enrolledStudentId && a.razorpayOrderId && (
                        <button
                          type="button"
                          disabled={busyAppId === a.id}
                          onClick={() => onResumePayment(a)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-[10px] font-black uppercase text-white disabled:opacity-50"
                        >
                          <CreditCard size={12} />
                          <span>{busyAppId === a.id ? 'Processing...' : 'Complete Pay / Issue ID'}</span>
                        </button>
                      )}
                      {a.enrolledStudentId && canEdit && (
                        <button
                          type="button"
                          disabled={busyAppId === a.id}
                          onClick={() => onRegenerateCode(a)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase text-amber-300 disabled:opacity-50"
                        >
                          <KeyRound size={12} />
                          <span>{busyAppId === a.id ? 'Issuing...' : 'New Verification Code'}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default AdmissionApplicationsTable;
