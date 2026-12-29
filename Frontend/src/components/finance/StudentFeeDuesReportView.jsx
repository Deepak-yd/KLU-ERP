import React from 'react';
import { AlertTriangle, Building2, Bus, GraduationCap, Printer, Receipt } from 'lucide-react';
import Card from '../ui/Card.jsx';

const formatInr = (val) => `INR ${Number(val || 0).toLocaleString('en-IN')}`;

const EmptyRow = ({ colSpan, text }) => (
  <tr>
    <td colSpan={colSpan} className="px-4 py-5 text-center text-xs text-slate-400">
      {text}
    </td>
  </tr>
);

const StudentFeeDuesReportView = ({ report, loading = false, onSelectPayCategory }) => {
  if (loading) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-6">
        <div className="h-44 animate-pulse rounded-xl bg-white/[0.04]" />
      </Card>
    );
  }

  if (!report) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-sm text-slate-400">
        Fee structure and consolidated dues report is currently unavailable.
      </Card>
    );
  }

  const semDues = Array.isArray(report.semFeeDues) ? report.semFeeDues : [];
  const hostelDues = Array.isArray(report.hostelFeeDues) ? report.hostelFeeDues : [];
  const transportDues = Array.isArray(report.transportFeeDues) ? report.transportFeeDues : [];
  const fineDues = Array.isArray(report.fineFeeDues) ? report.fineFeeDues : [];
  const consolidated = report.consolidatedDueList || {};

  return (
    <div className="space-y-6">
      <Card className="border-white/10 bg-white/[0.03] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-red-400">KL ERP · My SEM Fee Structure</p>
          <h2 className="text-lg font-black text-white">
            Fee Due Details of {report.universityId} {report.studentName ? `(${report.studentName})` : ''}
          </h2>
          <p className="text-xs text-slate-400">
            Year of Study: {report.currentYearOfStudy} · Calculations reflect live ERP demands, approved waivers &amp; Razorpay receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
        >
          <Printer size={14} /> Print Statement
        </button>
      </Card>

      {/* 1. Student Sem Fee Due Details */}
      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
          <GraduationCap size={16} className="text-red-500" />
          <h3 className="text-xs font-black uppercase tracking-widest text-white">Student Sem Fee Due Details</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Academic Year</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Semester</th>
                <th className="px-4 py-3">Without Concession</th>
                <th className="px-4 py-3">Concession</th>
                <th className="px-4 py-3">To Pay</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Receipt Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {semDues.length === 0 ? (
                <EmptyRow colSpan={10} text="No semester tuition fee demands found." />
              ) : semDues.map((r) => (
                <tr key={r.rowNo}>
                  <td className="px-4 py-3 font-mono text-slate-400">{r.rowNo}</td>
                  <td className="px-4 py-3 font-mono">{r.academicYear || '—'}</td>
                  <td className="px-4 py-3">{r.yearOfStudy}</td>
                  <td className="px-4 py-3">{r.semester || '—'}</td>
                  <td className="px-4 py-3 font-mono">{formatInr(r.totalAmountWithoutConcession)}</td>
                  <td className="px-4 py-3 font-mono text-sky-300">{formatInr(r.totalConcessionAmount)}</td>
                  <td className="px-4 py-3 font-mono font-bold text-white">{formatInr(r.toPay)}</td>
                  <td className="px-4 py-3 font-mono text-emerald-300">{formatInr(r.paid)}</td>
                  <td className={`px-4 py-3 font-mono font-bold ${r.duePayment > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                    {formatInr(r.duePayment)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-300 max-w-xs break-words">{r.receiptDetails || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 2. Student Hostel Fee Due Details */}
      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
          <Building2 size={16} className="text-red-500" />
          <h3 className="text-xs font-black uppercase tracking-widest text-white">Student Hostel Fee Due Details</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Academic Year</th>
                <th className="px-4 py-3">Campus</th>
                <th className="px-4 py-3">Room Type</th>
                <th className="px-4 py-3">Room Rent</th>
                <th className="px-4 py-3">Reg Fee</th>
                <th className="px-4 py-3">Electricity</th>
                <th className="px-4 py-3">Mess Fee</th>
                <th className="px-4 py-3">To Pay</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {hostelDues.length === 0 ? (
                <EmptyRow colSpan={11} text="No hostel fee records found." />
              ) : hostelDues.map((r) => (
                <tr key={r.rowNo}>
                  <td className="px-4 py-3 font-mono text-slate-400">{r.rowNo}</td>
                  <td className="px-4 py-3 font-mono">{r.academicYear || '—'}</td>
                  <td className="px-4 py-3">{r.campusName || '—'}</td>
                  <td className="px-4 py-3">{r.roomType || '—'}</td>
                  <td className="px-4 py-3 font-mono">{formatInr(r.roomRent)}</td>
                  <td className="px-4 py-3 font-mono">{formatInr(r.roomRegistrationFee)}</td>
                  <td className="px-4 py-3 font-mono">{formatInr(r.electricityDeposit)}</td>
                  <td className="px-4 py-3 font-mono">{formatInr(r.messFee)}</td>
                  <td className="px-4 py-3 font-mono font-bold text-white">{formatInr(r.toPay)}</td>
                  <td className="px-4 py-3 font-mono text-emerald-300">{formatInr(r.paid)}</td>
                  <td className={`px-4 py-3 font-mono font-bold ${r.duePayment > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                    {formatInr(r.duePayment)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 3 & 4. Transport & Fine Fee Dues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
            <Bus size={16} className="text-red-500" />
            <h3 className="text-xs font-black uppercase tracking-widest text-white">Student Transport Fee Due Details</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Sem</th>
                  <th className="px-4 py-3">To Pay</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {transportDues.length === 0 ? (
                  <EmptyRow colSpan={5} text="No transport fee dues." />
                ) : transportDues.map((r) => (
                  <tr key={r.rowNo}>
                    <td className="px-4 py-3 font-mono">{r.academicYear || '—'}</td>
                    <td className="px-4 py-3">{r.semester || '—'}</td>
                    <td className="px-4 py-3 font-mono">{formatInr(r.toPay)}</td>
                    <td className="px-4 py-3 font-mono text-emerald-300">{formatInr(r.paid)}</td>
                    <td className={`px-4 py-3 font-mono font-bold ${r.duePayment > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {formatInr(r.duePayment)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
            <AlertTriangle size={16} className="text-red-500" />
            <h3 className="text-xs font-black uppercase tracking-widest text-white">Student Fine Fee Due Details</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">To Pay List</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {fineDues.length === 0 ? (
                  <EmptyRow colSpan={4} text="No fine or penalty dues recorded." />
                ) : fineDues.map((r) => (
                  <tr key={r.rowNo}>
                    <td className="px-4 py-3 font-mono">{r.academicYear || '—'}</td>
                    <td className="px-4 py-3 text-slate-200">{r.toPayList}</td>
                    <td className="px-4 py-3 font-mono text-emerald-300">{formatInr(r.paid)}</td>
                    <td className={`px-4 py-3 font-mono font-bold ${r.duePayment > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {formatInr(r.duePayment)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* 5. Student Consolidate Due List */}
      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Receipt size={16} className="text-red-500" />
            <h3 className="text-xs font-black uppercase tracking-widest text-white">Student Consolidate Due List</h3>
          </div>
          <span className="text-xs font-black text-amber-300">
            Total Consolidated Due: {formatInr(consolidated.totalConsolidatedDue)}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 p-5 text-xs">
          {[
            ['Sem Fee Due', consolidated.semFeeDue, 'TUITION'],
            ['Hostel Fee Due', consolidated.hostelFeeDue, 'HOSTEL'],
            ['Transport Due', consolidated.transportFeeDue, 'OTHER_FEES'],
            ['Re-Reg Due', consolidated.reregistrationFeeDue, 'RE_REGISTRATION'],
            ['Betterment Due', consolidated.bettermentFeeDue, 'RE_REGISTRATION'],
            ['Certification Due', consolidated.certificationFeeDue, 'EXAM_CERTIFICATES'],
            ['Detained Due', consolidated.detainedFeeDue, 'DETAINED_COURSE_REG'],
            ['Fine Due', consolidated.fineDue, 'DUES'],
          ].map(([label, amount, headCode]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
              <p className={`text-sm font-black font-mono tabular-nums ${Number(amount || 0) > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                {formatInr(amount)}
              </p>
              {Number(amount || 0) > 0 && onSelectPayCategory && (
                <button
                  type="button"
                  onClick={() => onSelectPayCategory(headCode, amount)}
                  className="text-[10px] font-black uppercase tracking-wider text-red-400 hover:text-red-300"
                >
                  Pay Now →
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default StudentFeeDuesReportView;
