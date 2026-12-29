import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, KeyRound, Link2, Receipt } from 'lucide-react';
import Card from '../ui/Card.jsx';

const AdmissionCredentialsCard = ({ issued, onDismiss }) => {
  const [copiedKey, setCopiedKey] = useState('');

  if (!issued) return null;

  const onboardingUrl = `${window.location.origin}${issued.onboardingPath || '/student-onboarding'}`;

  const copyText = async (key, value) => {
    if (!value || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS test harnesses
    }
  };

  const fullInviteMessage = [
    `KL University ERP Student Activation`,
    `Student: ${issued.studentName || issued.universityId}`,
    `University Register ID: ${issued.universityId}`,
    `One-Time Verification Code: ${issued.verificationCode}`,
    `Shared Onboarding Link: ${onboardingUrl}`,
    `Note: Open the link, enter your University Register ID and verification code, fill in your profile details, and set your ERP login password (single-use).`,
  ].join('\n');

  return (
    <Card className="border-emerald-500/35 bg-emerald-500/10 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
              University Register ID Assigned &amp; Single-Use Onboarding Code Issued
            </p>
            <h2 className="mt-0.5 text-lg font-black text-white">
              {issued.studentName} · {issued.universityId}
            </h2>
            <p className="text-xs text-slate-300">
              Share this University Register ID, one-time verification code, and the shared student link.
            </p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl border border-white/15 px-3 py-1.5 text-[10px] font-black uppercase text-slate-300 hover:bg-white/10"
          >
            Dismiss
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl border border-white/15 bg-black/40 p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">University Register ID</p>
            <p className="mt-1 font-mono text-base font-black text-red-400 truncate">{issued.universityId}</p>
          </div>
          <button
            type="button"
            onClick={() => copyText('id', issued.universityId)}
            aria-label="Copy University Register ID"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
          >
            {copiedKey === 'id' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
        </div>

        <div className="rounded-2xl border border-white/15 bg-black/40 p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <KeyRound size={11} className="text-amber-400" /> Single-Use Code
            </p>
            <p className="mt-1 font-mono text-base font-black text-amber-300 truncate">
              {issued.verificationCode || 'Active'}
            </p>
          </div>
          {issued.verificationCode && (
            <button
              type="button"
              onClick={() => copyText('code', issued.verificationCode)}
              aria-label="Copy Verification Code"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
            >
              {copiedKey === 'code' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-white/15 bg-black/40 p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
              <Link2 size={11} className="text-sky-400" /> Shared Onboarding Link
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-sky-300 truncate">{onboardingUrl}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => copyText('link', onboardingUrl)}
              aria-label="Copy Shared Link"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
            >
              {copiedKey === 'link' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
            <a
              href={issued.onboardingPath || '/student-onboarding'}
              target="_blank"
              rel="noreferrer"
              aria-label="Open Student Onboarding Link"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
        {issued.receiptNo ? (
          <div className="inline-flex items-center gap-2 text-slate-300">
            <Receipt size={14} className="text-emerald-400" aria-hidden="true" />
            <span>
              Paid INR {Number(issued.amountPaidInr || 15000).toLocaleString('en-IN')} · Receipt{' '}
              <strong className="font-mono text-white">{issued.receiptNo}</strong>
              {issued.razorpayPaymentId ? ` · Razorpay ${issued.razorpayPaymentId}` : ''}
            </span>
          </div>
        ) : (
          <span className="text-slate-300">Expires in 7 days or immediately after one submission.</span>
        )}

        <button
          type="button"
          onClick={() => copyText('invite', fullInviteMessage)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-white"
        >
          {copiedKey === 'invite' ? <Check size={13} /> : <Copy size={13} />}
          <span>{copiedKey === 'invite' ? 'Copied Invite Details' : 'Copy Full Student Invite'}</span>
        </button>
      </div>
    </Card>
  );
};

export default AdmissionCredentialsCard;
