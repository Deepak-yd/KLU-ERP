import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowUpRight, BookOpen, Calendar, CalendarCheck,
  CheckCircle2, Clock, CreditCard, FileText, Play, QrCode, ShieldCheck
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const STATUS_BADGE = {
  OK: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  ACTIVE: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
  ACTION: 'border-red-500/35 bg-red-500/15 text-red-300',
  WARN: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  INFO: 'border-white/15 bg-white/5 text-slate-300',
};

const ProfileDateScheduleSection = ({
  dateSummary,
  loading,
  selectedDate,
  onRunDateFunctions,
}) => {
  if (loading && !dateSummary) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-6 text-xs text-slate-400">
        Running ERP date functions for {selectedDate}...
      </Card>
    );
  }

  if (!dateSummary) return null;

  const checks = Array.isArray(dateSummary.executedChecks) ? dateSummary.executedChecks : [];
  const classes = Array.isArray(dateSummary.scheduledClasses) ? dateSummary.scheduledClasses : [];
  const attendance = Array.isArray(dateSummary.attendanceRecords) ? dateSummary.attendanceRecords : [];
  const passes = Array.isArray(dateSummary.activePasses) ? dateSummary.activePasses : [];
  const payments = Array.isArray(dateSummary.paymentsOnDate) ? dateSummary.paymentsOnDate : [];
  const assignments = Array.isArray(dateSummary.assignmentsDue) ? dateSummary.assignmentsDue : [];

  return (
    <div role="tabpanel" id="profile-panel-date" aria-labelledby="profile-tab-date" className="space-y-5">
      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <Calendar size={16} className="text-red-500" aria-hidden="true" />
              <span>Date-Triggered ERP Functions · {dateSummary.selectedDate} ({dateSummary.dayFullName})</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Resolved term: <strong className="text-slate-200">{dateSummary.resolvedSemester}</strong> · Last executed: {dateSummary.serverTimestamp ? new Date(dateSummary.serverTimestamp).toLocaleTimeString() : 'Live'}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onRunDateFunctions}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white"
          >
            <Play size={12} aria-hidden="true" />
            <span>{loading ? 'Running...' : 'Re-Run Functions'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {checks.map((chk) => (
            <div key={chk.key} className="rounded-2xl border border-white/10 bg-black/25 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-white">{chk.title}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${STATUS_BADGE[chk.status] || STATUS_BADGE.INFO}`}>
                    {chk.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{chk.detail}</p>
              </div>
              {chk.actionPath && (
                <Link
                  to={chk.actionPath}
                  className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-red-600 hover:border-red-600 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white transition-colors"
                >
                  <span>{chk.actionLabel}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white border-b border-white/10 pb-2.5">
            <BookOpen size={15} className="text-red-500" aria-hidden="true" />
            <span>Classes Scheduled on {dateSummary.dayCode} ({classes.length})</span>
          </h4>
          {classes.length === 0 ? (
            <p className="text-xs text-slate-400">No scheduled classes on {dateSummary.dayFullName}.</p>
          ) : (
            <div className="space-y-2">
              {classes.map((c, idx) => (
                <div key={`${c.courseCode}-${c.sectionCode}-${idx}`} className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-red-400">{c.courseCode}</span>
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">Sec {c.sectionCode || 'S11'}</span>
                      <span className="font-bold text-white">{c.courseName}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Slot {c.slotCode} · {c.timeFrame} · {c.room || 'Campus'} · {c.instructor || 'Faculty'}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-300">{c.semester}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
          <h4 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white border-b border-white/10 pb-2.5">
            <CalendarCheck size={15} className="text-emerald-400" aria-hidden="true" />
            <span>Attendance Logs on {dateSummary.selectedDate} ({attendance.length})</span>
          </h4>
          {attendance.length === 0 ? (
            <p className="text-xs text-slate-400">No attendance entries marked for {dateSummary.selectedDate}.</p>
          ) : (
            <div className="space-y-2">
              {attendance.map((a, idx) => (
                <div key={`${a.courseCode}-${idx}`} className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-red-400 mr-2">{a.courseCode}</span>
                    <span className="font-bold text-white">{a.subjectName}</span>
                    <p className="text-[11px] text-slate-400">
                      {a.sectionCode ? `Sec ${a.sectionCode} · ` : ''}{a.referenceUser || 'Logged'}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                    a.status === 'PRESENT' ? 'bg-emerald-500/15 text-emerald-300'
                      : a.status === 'ABSENT' ? 'bg-red-500/15 text-red-300'
                        : 'bg-sky-500/15 text-sky-300'
                  }`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs">
          <p className="flex items-center gap-1.5 font-black uppercase tracking-wider text-white">
            <QrCode size={14} className="text-red-500" /> Active Gate Passes ({passes.length})
          </p>
          {passes.length === 0 ? (
            <p className="text-slate-400">No out-passes active on {dateSummary.selectedDate}.</p>
          ) : passes.map((p) => (
            <div key={p.id} className="rounded-lg border border-white/10 bg-black/25 p-2.5">
              <p className="font-bold text-white">{p.studentUsername} · {p.status}</p>
              <p className="text-[11px] text-slate-400">{p.reason}</p>
            </div>
          ))}
        </Card>

        <Card className="border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs">
          <p className="flex items-center gap-1.5 font-black uppercase tracking-wider text-white">
            <CreditCard size={14} className="text-emerald-400" /> Date Payments ({payments.length})
          </p>
          {payments.length === 0 ? (
            <p className="text-slate-400">No fee payments captured on {dateSummary.selectedDate}.</p>
          ) : payments.map((tx) => (
            <div key={tx.receiptNo} className="rounded-lg border border-white/10 bg-black/25 p-2.5">
              <p className="font-bold text-white">{tx.feeHead} · INR {Number(tx.amountInr || 0).toLocaleString('en-IN')}</p>
              <p className="font-mono text-[10px] text-emerald-300">{tx.receiptNo} · {tx.status}</p>
            </div>
          ))}
        </Card>

        <Card className="border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs">
          <p className="flex items-center gap-1.5 font-black uppercase tracking-wider text-white">
            <FileText size={14} className="text-amber-400" /> Upcoming Deadlines ({assignments.length})
          </p>
          {assignments.length === 0 ? (
            <p className="text-slate-400">No assignments due within 7 days of {dateSummary.selectedDate}.</p>
          ) : assignments.map((asg) => (
            <div key={asg.id} className="rounded-lg border border-white/10 bg-black/25 p-2.5">
              <p className="font-bold text-white">{asg.title}</p>
              <p className="text-[11px] text-slate-400">{asg.courseName} · Due {new Date(asg.deadline).toLocaleDateString()}</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
};

export default ProfileDateScheduleSection;
