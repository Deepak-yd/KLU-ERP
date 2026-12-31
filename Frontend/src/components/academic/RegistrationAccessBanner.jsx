import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, Save, ShieldCheck, Unlock } from 'lucide-react';
import Card from '../ui/Card.jsx';

const MODES = [
  'Regular Course Registration',
  'Betterment Course Registration',
  'Fail/ReCourse Registration',
  'Detain Course Registration',
  'Certificate Course Registration',
];

const RegistrationAccessBanner = ({
  workspace,
  semester,
  mode,
  savingRegistration,
  actionBusy = false,
  onChangeSemester,
  onChangeMode,
  onSaveRegistration,
}) => {
  const semesters = workspace?.availableSemesters || ['2026-27 ODD', '2026-27 EVEN', '2027-28 ODD', '2027-28 EVEN'];
  const totalCredits = workspace?.totalCredits ?? 0;
  const maxCredits = workspace?.maxCredits ?? 24;
  const feesCleared = Boolean(workspace?.feesCleared);
  const accessGranted = Boolean(workspace?.accessGranted);
  const registrationSaved = Boolean(workspace?.registrationSaved);
  const canModify = Boolean(workspace?.canModify);
  const canSave = Boolean(workspace?.canSave);
  const dueInr = workspace?.outstandingFeeDue ?? 0;

  return (
    <Card className="border-white/10 bg-white/[0.03] p-5 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-white/10 pb-4">
        {!registrationSaved ? (
          <div className="flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                disabled={actionBusy}
                onClick={() => onChangeMode(m)}
                className={`rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  mode === m
                    ? 'bg-red-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {m.replace(' Registration', '')}
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-300">
            <CheckCircle2 size={15} />
            <span>Saved &amp; Updated in ERP · {semester}</span>
          </div>
        )}

        <label className="flex items-center gap-2.5 text-xs">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Semester</span>
          <select
            value={semester}
            disabled={actionBusy}
            onChange={(e) => onChangeSemester(e.target.value)}
            className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-bold text-white outline-none focus:border-red-500"
          >
            {semesters.map((sem) => (
              <option key={sem} value={sem} className="bg-[#101015]">
                {sem}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
          feesCleared ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-red-500/30 bg-red-500/10'
        }`}>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">1. Fee Dues Status</p>
            <p className="mt-1 text-sm font-black text-white">
              {feesCleared ? 'INR 0 · Dues Cleared' : `INR ${Number(dueInr).toLocaleString('en-IN')} Due`}
            </p>
          </div>
          {feesCleared ? (
            <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" aria-hidden="true" />
          ) : (
            <Link
              to="/portal/finance/fees"
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3 py-2 text-[10px] font-black uppercase text-white flex-shrink-0"
            >
              <CreditCard size={12} /> Pay Fees
            </Link>
          )}
        </div>

        <div className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
          accessGranted || registrationSaved ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-amber-500/30 bg-amber-500/10'
        }`}>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">2. Faculty Verification</p>
            <p className="mt-1 text-sm font-black text-white">
              {registrationSaved
                ? `Saved in ERP (${workspace.grantedBy || 'Verified'})`
                : accessGranted
                  ? `Verified by ${workspace.grantedBy || 'Faculty'}`
                  : 'Pending Verification'}
            </p>
          </div>
          {accessGranted || registrationSaved ? (
            <Unlock size={20} className="text-emerald-400 flex-shrink-0" aria-hidden="true" />
          ) : (
            <Lock size={20} className="text-amber-400 flex-shrink-0" aria-hidden="true" />
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Semester Credits</span>
            <span className="font-black text-white tabular-nums">{totalCredits} / {maxCredits}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full transition-all ${canModify || registrationSaved ? 'bg-red-600' : 'bg-slate-500'}`}
              style={{ width: `${Math.min(100, (totalCredits / maxCredits) * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck size={12} className={registrationSaved ? 'text-emerald-400' : 'text-amber-400'} />
            <span>
              {registrationSaved
                ? 'Locked in ERP after Save'
                : canModify
                  ? 'Draft open — select courses & click Save'
                  : 'Locked'}
            </span>
          </p>
        </div>
      </div>

      {canModify && (
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs">
            <p className="font-black uppercase tracking-wider text-emerald-300">
              Submit Course Registration for Approval
            </p>
            <p className="mt-0.5 text-slate-200">
              Your draft is locked after submission. The advisor must approve it before confirmed enrollment, timetable and course group membership are updated.
            </p>
          </div>
          <button
            type="button"
            disabled={!canSave || actionBusy}
            onClick={onSaveRegistration}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-600/25 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Save size={15} aria-hidden="true" />
            <span>
              {savingRegistration
                ? 'Saving to ERP...'
                : canSave
                  ? `Save Registration (${workspace?.registrations?.length || 0} Courses)`
                  : 'Add Courses Below to Save'}
            </span>
          </button>
        </div>
      )}

      {registrationSaved && (
        <div role="status" className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-200 flex items-start gap-3">
          <Lock size={16} className="mt-0.5 flex-shrink-0 text-sky-400" aria-hidden="true" />
          <div>
            <p className="font-black uppercase tracking-wider text-sky-300">
              Registration Saved &amp; Locked in ERP
            </p>
            <p className="mt-0.5">
              Your {semester} courses are saved in the ERP. To change or re-register courses, contact your Faculty Advisor in Student Fee Verification to deregister these courses and re-open semester registration.
            </p>
          </div>
        </div>
      )}
    </Card>
  );
};

export default RegistrationAccessBanner;
