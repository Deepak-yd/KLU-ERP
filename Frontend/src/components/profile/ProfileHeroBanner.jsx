import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Calendar, Check, Clock, Copy, KeyRound, Package,
  Play, RotateCcw, ShieldCheck, SlidersHorizontal, UserCog
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const ROLE_STYLES = {
  ADMIN: {
    pill: 'bg-red-500/15 text-red-300 border-red-500/30',
    glow: 'from-red-600/20 via-rose-500/5 to-transparent',
    subtitle: 'Campus Governance & System Administration',
  },
  STUDENT: {
    pill: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    glow: 'from-sky-500/20 via-red-500/5 to-transparent',
    subtitle: 'Academic Portal & Residence Hall Identity',
  },
  FACULTY: {
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    glow: 'from-emerald-500/20 via-sky-500/5 to-transparent',
    subtitle: 'Faculty Academic Instruction & Evaluation',
  },
  WARDEN: {
    pill: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    glow: 'from-amber-500/20 via-red-500/5 to-transparent',
    subtitle: 'Residence Hall Operations & Gate Pass Authority',
  },
  ADMISSION: {
    pill: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    glow: 'from-purple-500/20 via-red-500/5 to-transparent',
    subtitle: 'Admissions Office · Registration, ₹15k Fee & University ID Allocation',
  },
};

const ProfileHeroBanner = ({
  profile,
  bioCard = null,
  canManageUsers,
  hostelPath,
  onSelectSecurityTab,
  selectedDate,
  todayDate,
  dateSummary,
  runningDateFn,
  onChangeDate,
  onResetToday,
  onRunDateFunctions,
  onOpenDateTab,
}) => {
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const ticker = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(ticker);
  }, []);

  const liveDateLabel = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const liveTimeLabel = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const roleStyle = ROLE_STYLES[profile.role] || ROLE_STYLES.STUDENT;
  const initials = (profile.name || profile.username || 'KL')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const hallLabel = profile.hostelBlock
    ? `${profile.hostelBlock}${profile.roomNumber ? ` · Room ${profile.roomNumber}` : ''}`
    : profile.role === 'WARDEN'
      ? 'All Residence Halls'
      : 'Non-Resident / Unassigned';

  const handleCopyId = async () => {
    const idText = profile.institutionalId || profile.username || '';
    if (!idText || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(idText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked in non-secure test harnesses
    }
  };

  return (
    <Card className="relative border-white/10 bg-white/[0.04] p-6 md:p-8">
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${roleStyle.glow}`} />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative flex-shrink-0">
            <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-3xl bg-red-600 text-2xl sm:text-3xl font-black tracking-tight text-white shadow-xl shadow-red-600/25">
              {initials}
            </div>
            <span
              title={profile.active ? 'Account Active' : 'Account Inactive'}
              className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0b0b0f] ${
                profile.active ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-slate-200'
              }`}
            >
              <ShieldCheck size={12} aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${roleStyle.pill}`}>
                {profile.role}
              </span>
              {profile.packageName && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  <Package size={12} className="text-red-400" aria-hidden="true" />
                  {profile.packageName}
                </span>
              )}
              {profile.hasCustomOverrides && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <SlidersHorizontal size={11} aria-hidden="true" /> Custom Overrides
                </span>
              )}
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {profile.name || profile.username}
              </h2>
              <p className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-slate-400">
                {roleStyle.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <button
                type="button"
                onClick={handleCopyId}
                aria-label="Copy institutional ID"
                className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs font-bold text-slate-200 hover:border-red-500/40 hover:bg-white/10 transition-colors tabular-nums"
              >
                <span className="text-slate-400">ID:</span>
                <span className="text-white">{profile.institutionalId || profile.username}</span>
                {copied ? (
                  <Check size={13} className="text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy size={13} className="text-slate-400" aria-hidden="true" />
                )}
              </button>

              {profile.department && (
                <span className="inline-flex min-h-[36px] items-center rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300">
                  {profile.department}
                </span>
              )}

              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300">
                <Building2 size={14} aria-hidden="true" />
                <span>Hall: {hallLabel}</span>
              </span>

              {(bioCard?.regulation || bioCard?.program) && (
                <span className="inline-flex min-h-[36px] items-center rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5 font-mono text-xs font-bold text-sky-300">
                  {bioCard.regulation || 'R24'} · {bioCard.program || 'UG'}
                </span>
              )}

              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <Clock size={13} aria-hidden="true" />
                <span>Live: {liveDateLabel} · {liveTimeLabel}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
          {hostelPath && (
            <Link
              to={hostelPath}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors"
            >
              <Building2 size={15} className="text-red-400" aria-hidden="true" />
              {profile.role === 'STUDENT' ? 'Hall & Out-Pass' : 'Hostel Operations'}
            </Link>
          )}

          {canManageUsers && (
            <Link
              to="/portal/admin/users"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors"
            >
              <UserCog size={15} className="text-red-400" aria-hidden="true" />
              Manage Users
            </Link>
          )}

          <button
            type="button"
            onClick={onSelectSecurityTab}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-red-600/20 transition-colors"
          >
            <KeyRound size={15} aria-hidden="true" />
            Security &amp; Password
          </button>
        </div>
      </div>

      <div className="relative mt-6 pt-5 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
              <Calendar size={13} className="text-red-500" aria-hidden="true" />
              Active ERP Date:
            </span>
            <input
              type="date"
              aria-label="Select profile date"
              value={selectedDate}
              onChange={(e) => onChangeDate?.(e.target.value)}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-white outline-none focus:border-red-500"
            />
          </label>

          {selectedDate !== todayDate && (
            <button
              type="button"
              onClick={onResetToday}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-[11px] font-bold text-slate-200"
            >
              <RotateCcw size={12} /> Live Today
            </button>
          )}

          <button
            type="button"
            disabled={runningDateFn}
            onClick={onRunDateFunctions}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-white transition-colors"
          >
            <Play size={12} aria-hidden="true" />
            <span>{runningDateFn ? 'Running...' : 'Run Date Functions'}</span>
          </button>
        </div>

        {dateSummary && (
          <button
            type="button"
            onClick={onOpenDateTab}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 hover:bg-sky-500/15 px-3.5 py-2 text-xs text-sky-200 text-left transition-colors"
          >
            <span className="font-mono font-black text-sky-300">{dateSummary.dayCode}</span>
            <span>·</span>
            <span>{dateSummary.resolvedSemester}</span>
            <span>·</span>
            <span className="font-bold text-white">{dateSummary.scheduledClasses?.length || 0} Class(es)</span>
            <span>·</span>
            <span className="font-bold text-emerald-300">{dateSummary.attendanceRecords?.length || 0} Attendance</span>
          </button>
        )}
      </div>
    </Card>
  );
};

export default ProfileHeroBanner;
