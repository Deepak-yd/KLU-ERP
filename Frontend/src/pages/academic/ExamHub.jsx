import React, { useEffect, useMemo, useState } from 'react';
import { QrCode, CheckCircle2, Printer } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { FourGateComplianceCard } from '../../components/erp/ErpArchetypes';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { ACADEMIC_YEARS, SEMESTER_TERMS, buildTermLabel, matchesYearAndSemester } from '../../utils/academicTerm.js';

const ExamHub = () => {
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0]);
  const [semesterTerm, setSemesterTerm] = useState(SEMESTER_TERMS[0]);
  const [hallTicket, setHallTicket] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [condonations, setCondonations] = useState([]);
  const [condForm, setCondForm] = useState({ courseCode: '', attendancePct: '', reason: '', proofUrl: '' });
  const [condMsg, setCondMsg] = useState('');
  const [error, setError] = useState('');

  const loadExamData = async () => {
    setError('');
    try {
      const [ht, regs, conds] = await Promise.all([
        apiFetch('/api/academic/hall-ticket').catch(() => null),
        apiFetch('/api/academic/registrations/my').catch(() => []),
        apiFetch('/api/academic/condonation').catch(() => []),
      ]);
      setHallTicket(ht);
      setRegistrations(Array.isArray(regs) ? regs : []);
      setCondonations(Array.isArray(conds) ? conds : []);
    } catch (err) {
      setError(err.message || 'Unable to load hall ticket.');
    }
  };

  useEffect(() => {
    loadExamData();
  }, []);

  const submitCondonation = async (e) => {
    e.preventDefault();
    setError('');
    setCondMsg('');
    try {
      await apiFetch('/api/academic/condonation', {
        method: 'POST',
        body: JSON.stringify({
          courseCode: condForm.courseCode.trim(),
          attendancePct: Number(condForm.attendancePct),
          reason: condForm.reason.trim(),
          proofUrl: condForm.proofUrl.trim(),
        }),
      });
      setCondMsg('Attendance Condonation (W3) submitted to Faculty Mentor / HOD for review.');
      setCondForm({ courseCode: '', attendancePct: '', reason: '', proofUrl: '' });
      await loadExamData();
    } catch (err) {
      setError(err.message || 'Unable to submit condonation request.');
    }
  };

  const filteredRegs = useMemo(
    () =>
      registrations.filter(
        (r) =>
          (r.status === 'SAVED' || r.status === 'CONFIRMED') &&
          matchesYearAndSemester(r.semester, academicYear, semesterTerm)
      ),
    [registrations, academicYear, semesterTerm]
  );

  const blockers = hallTicket?.blockers || [];
  const attendanceFailed = blockers.some((b) => b.toLowerCase().includes('attendance'));
  const feeFailed = blockers.some((b) => b.toLowerCase().includes('fee'));
  const libraryFailed = blockers.some((b) => b.toLowerCase().includes('library'));
  const termLabel = buildTermLabel(academicYear, semesterTerm);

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
      passed: filteredRegs.length > 0,
      detail: `${filteredRegs.length} Saved Course(s) in ${termLabel}`,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Examination Compliance Gate</p>
        <h1 className="text-3xl font-black tracking-tight text-white">Hallticket &amp; Admit Card</h1>
        <p className="text-sm text-slate-400">Live 4-gate compliance check scoped by Academic Year &amp; Semester.</p>
      </div>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <FourGateComplianceCard
        title={hallTicket ? `Compliance Status · ${hallTicket.studentId} (${hallTicket.studentName})` : 'Checking 4-Gate Eligibility...'}
        gates={gates}
      />

      {(attendanceFailed || condonations.length > 0) && (
        <div className="rounded-2xl border border-amber-500/25 bg-white/[0.03] p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-white">Attendance Condonation (W3)</h2>
            <p className="text-xs text-slate-400">
              Students between 65% and 74.9% attendance can submit medical/on-duty condonation requests; approval unlocks Hallticket eligibility.
            </p>
          </div>
          {condMsg && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {condMsg}
            </div>
          )}
          {attendanceFailed && (
            <form onSubmit={submitCondonation} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                list="hallticket-reg-courses"
                required
                placeholder="Course Code (or OVERALL)"
                value={condForm.courseCode}
                onChange={(e) => setCondForm({ ...condForm, courseCode: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <datalist id="hallticket-reg-courses">
                {registrations.map((r) => (
                  <option key={r.id || r.courseCode} value={r.courseCode} />
                ))}
              </datalist>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                required
                placeholder="Current Attendance %"
                value={condForm.attendancePct}
                onChange={(e) => setCondForm({ ...condForm, attendancePct: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Medical / OD Reason"
                value={condForm.reason}
                onChange={(e) => setCondForm({ ...condForm, reason: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Proof URL (optional)"
                  value={condForm.proofUrl}
                  onChange={(e) => setCondForm({ ...condForm, proofUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
                />
                <button type="submit" className="rounded-lg bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap">
                  Apply W3
                </button>
              </div>
            </form>
          )}
          {condonations.length > 0 && (
            <div className="space-y-2">
              {condonations.map((c) => (
                <div key={c.id} className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-white">{c.courseCode}</span>
                    <span className="text-slate-400"> · {c.attendancePct}% · {c.reason}</span>
                    {c.approvedBy && <span className="text-slate-500"> · Reviewed by {c.approvedBy}</span>}
                  </div>
                  <span className={`font-bold ${
                    c.status === 'APPROVED' ? 'text-emerald-400' : c.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {hallTicket?.eligible && (
        <div className="rounded-2xl border border-emerald-500/30 bg-white/[0.04] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-black text-white">OFFICIAL ADMIT CARD · {termLabel.toUpperCase()}</div>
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
            <CheckCircle2 className="w-4 h-4" /> Verified against attendance, fees, and {filteredRegs.length} saved registered course(s).
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamHub;
