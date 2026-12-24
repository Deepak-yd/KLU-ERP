import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowUpRight, Building2, CheckCircle2,
  Clock, QrCode, ShieldCheck, XCircle
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const STATUS_BADGE = {
  WARDEN_APPROVED: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  REQUESTED: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  REJECTED: 'border-red-500/30 bg-red-500/15 text-red-300',
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

const ProfileHallSection = ({
  profile,
  hostelPath,
  canViewExams,
}) => {
  const passes = Array.isArray(profile.recentGatePasses) ? profile.recentGatePasses : [];
  const isManager = profile.role === 'WARDEN' || profile.role === 'ADMIN';
  const isStudent = profile.role === 'STUDENT';

  return (
    <div
      role="tabpanel"
      id="profile-panel-hall"
      aria-labelledby="profile-tab-hall"
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 border-white/10 bg-white/[0.03] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
                <Building2 size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-white">
                  {isManager ? 'Residence Hall Administration' : 'Residence Hall Assignment'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isManager
                    ? 'Hostel jurisdiction, resident load, and active gate-pass oversight.'
                    : 'Your assigned campus hostel hall, room number, and residential standing.'}
                </p>
              </div>
            </div>

            {hostelPath && (
              <Link
                to={hostelPath}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-white transition-colors"
              >
                <span>{isManager ? 'Open Hostel Desk' : 'Request Out-Pass'}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hall / Hostel Block</p>
              <p className="mt-1 text-base font-black text-white">
                {profile.hostelBlock || (isManager ? 'All Campus Blocks' : 'Unassigned')}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                {isManager ? 'Office / Cabin' : 'Room Number'}
              </p>
              <p className="mt-1 text-base font-black text-white tabular-nums">
                {profile.roomNumber || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                {isManager ? 'Managed Residents' : 'Residency Status'}
              </p>
              <p className="mt-1 text-base font-black text-white tabular-nums">
                {isManager
                  ? `${profile.managedResidentsCount ?? 0} Students`
                  : (profile.hostelBlock ? 'Hostel Resident' : 'Day Scholar')}
              </p>
            </div>
          </div>

          {isManager && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-amber-300 font-semibold">
                <Clock size={15} aria-hidden="true" />
                <span>Pending Gate Passes Awaiting Approval:</span>
                <strong className="text-white tabular-nums">{profile.pendingHostelPassesCount ?? 0}</strong>
              </div>
              {hostelPath && (
                <Link to={hostelPath} className="font-black uppercase tracking-wider text-amber-200 hover:text-white underline">
                  Review Requests
                </Link>
              )}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 border-white/10 bg-white/[0.03] p-6 space-y-5">
          {isStudent ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
                    <QrCode size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-white">Exam Hall Readiness</h3>
                    <p className="mt-0.5 text-xs text-slate-400">Live eligibility across attendance and fee gates.</p>
                  </div>
                </div>
                {profile.hallTicketEligible ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 size={12} aria-hidden="true" /> Eligible
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <AlertTriangle size={12} aria-hidden="true" /> Action Needed
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <span className="text-slate-300 font-semibold">Attendance Threshold (&ge; 75%)</span>
                  <span className={`font-black tabular-nums ${(profile.attendancePercentage ?? 0) >= 75 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {profile.attendancePercentage ?? 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <span className="text-slate-300 font-semibold">Fee Clearance (= INR 0)</span>
                  <span className={`font-black tabular-nums ${(profile.feeDue ?? 0) <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    INR {Number(profile.feeDue ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {Array.isArray(profile.hallTicketBlockers) && profile.hallTicketBlockers.length > 0 && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-300 space-y-1">
                  {profile.hallTicketBlockers.map((blocker) => (
                    <div key={blocker} className="flex items-center gap-2">
                      <XCircle size={13} className="flex-shrink-0" aria-hidden="true" />
                      <span>{blocker}</span>
                    </div>
                  ))}
                </div>
              )}

              {canViewExams && (
                <Link
                  to="/portal/exams"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-red-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors"
                >
                  <span>Open Exam Hall Ticket</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                  <ShieldCheck size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-white">Campus Hall Standing</h3>
                  <p className="mt-0.5 text-xs text-slate-400">Role-linked hall &amp; operational clearance.</p>
                </div>
              </div>
              <div className="space-y-3 text-xs text-slate-300">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <span>Portal Role</span>
                  <strong className="text-white">{profile.role}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <span>Department / Unit</span>
                  <strong className="text-white">{profile.department || 'Central Campus'}</strong>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                  <span>Hall / Office</span>
                  <strong className="text-white">{profile.hostelBlock || 'Unassigned'}</strong>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white">
              {isManager ? 'Latest Campus Hall Gate Passes' : 'Recent Hostel Out-Pass Activity'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {isManager
                ? 'Most recent student gate-pass submissions across residence halls.'
                : 'Latest 5 gate-pass requests and QR approvals linked to your account.'}
            </p>
          </div>
          {hostelPath && (
            <Link to={hostelPath} className="text-xs font-bold text-red-400 hover:underline">
              View All Passes
            </Link>
          )}
        </div>

        {passes.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">No hostel gate-pass records found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {passes.map((pass) => (
              <div
                key={pass.id}
                className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-white">
                      {pass.hostelBlock} · Room {pass.roomNo}
                      {isManager && pass.studentUsername ? ` (${pass.studentUsername})` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{pass.reason || 'Hostel movement pass'}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${STATUS_BADGE[pass.status] || 'border-white/15 bg-white/5 text-slate-300'}`}>
                    {pass.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2 text-[11px] text-slate-400 tabular-nums">
                  <span>Out: {formatDateTime(pass.outTime)}</span>
                  {pass.qrCode && (
                    <span className="font-mono font-bold text-emerald-400">QR: {pass.qrCode}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default ProfileHallSection;
