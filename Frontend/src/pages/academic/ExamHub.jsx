import React, { useEffect, useState } from 'react';
import { QrCode, CheckCircle2, Printer } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { FourGateComplianceCard } from '../../components/erp/ErpArchetypes';

const ExamHub = () => {
  const [hallTicket, setHallTicket] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch('/api/academic/hall-ticket').catch(() => null),
      apiFetch('/api/academic/registrations/my').catch(() => []),
    ])
      .then(([ht, regs]) => {
        setHallTicket(ht);
        setRegistrations(Array.isArray(regs) ? regs : []);
      })
      .catch((err) => setError(err.message || 'Unable to load hall ticket.'));
  }, []);

  const blockers = hallTicket?.blockers || [];
  const attendanceFailed = blockers.some((b) => b.toLowerCase().includes('attendance'));
  const feeFailed = blockers.some((b) => b.toLowerCase().includes('fee'));
  const libraryFailed = blockers.some((b) => b.toLowerCase().includes('library'));

  const gates = [
    {
      label: 'Attendance >= 75%',
      passed: hallTicket ? !attendanceFailed : false,
      detail: attendanceFailed ? blockers.find((b) => b.toLowerCase().includes('attendance')) : 'Threshold Met',
      ctaTo: '/portal/student/attendance',
      ctaLabel: 'Apply Condonation (W3)',
    },
    {
      label: 'Fee Due = INR 0',
      passed: hallTicket ? !feeFailed : false,
      detail: feeFailed ? blockers.find((b) => b.toLowerCase().includes('fee')) : 'All Dues Cleared',
      ctaTo: '/portal/finance/fees',
      ctaLabel: 'Pay Dues',
    },
    {
      label: 'Library Fine = INR 0',
      passed: hallTicket ? !libraryFailed : false,
      detail: libraryFailed ? blockers.find((b) => b.toLowerCase().includes('library')) : 'No Overdue Fines',
      ctaTo: '/portal/services/library',
      ctaLabel: 'View Library',
    },
    {
      label: 'Exam Reg Confirmed',
      passed: true,
      detail: `${registrations.length} Registered Courses`,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Examination Compliance Gate</p>
        <h1 className="text-3xl font-black tracking-tight text-white">Hallticket &amp; Admit Card</h1>
        <p className="text-sm text-slate-400">Live 4-gate compliance check across Academics, Finance, and Library.</p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <FourGateComplianceCard
        title={hallTicket ? `Compliance Status · ${hallTicket.studentId} (${hallTicket.studentName})` : 'Checking 4-Gate Eligibility...'}
        gates={gates}
      />

      {hallTicket?.eligible && (
        <div className="rounded-2xl border border-emerald-500/30 bg-white/[0.04] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-black text-white">OFFICIAL ADMIT CARD · 2026-27 ODD SEM</div>
                <div className="text-xs font-mono text-emerald-400">QR Hash: {hallTicket.qrHash}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="w-4 h-4" /> Print / Download PDF
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4" /> Verified against attendance, fees, and academic eligibility gates.
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamHub;
