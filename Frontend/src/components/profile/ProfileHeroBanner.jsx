import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Check, Copy, KeyRound, Package,
  ShieldCheck, SlidersHorizontal, UserCog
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
};

const ProfileHeroBanner = ({
  profile,
  canManageUsers,
  hostelPath,
  onSelectSecurityTab,
}) => {
  const [copied, setCopied] = useState(false);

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
    </Card>
  );
};

export default ProfileHeroBanner;
