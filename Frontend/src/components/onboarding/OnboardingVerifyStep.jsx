import React from 'react';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';

const OnboardingVerifyStep = ({
  universityId,
  verificationCode,
  onChangeUniversityId,
  onChangeVerificationCode,
  onSubmit,
  loading,
  error,
}) => (
  <form onSubmit={onSubmit} className="space-y-6">
    <div className="space-y-2">
      <div className="inline-flex items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-red-400">
        <ShieldCheck size={13} aria-hidden="true" />
        University ID Verification
      </div>
      <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
        Student Self-Onboarding &amp; Profile Activation
      </h1>
      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
        Only students pre-registered with a KL University Register ID can submit details and set their ERP login password through this single-use link.
      </p>
    </div>

    {error && (
      <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs sm:text-sm text-red-300">
        {error}
      </div>
    )}

    <div className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
          University Register ID *
        </span>
        <input
          type="text"
          required
          value={universityId}
          onChange={(e) => onChangeUniversityId(e.target.value)}
          placeholder="e.g. 26000010001"
          className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3.5 font-mono text-sm font-bold text-white outline-none focus:border-red-500"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
          Single-Use Verification Code *
        </span>
        <div className="relative">
          <KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            required
            value={verificationCode}
            onChange={(e) => onChangeVerificationCode(e.target.value)}
            placeholder="e.g. KLU-XXXXXXXX"
            className="w-full rounded-xl border border-white/15 bg-black/40 py-3.5 pl-11 pr-4 font-mono text-sm font-bold uppercase text-white outline-none focus:border-red-500"
          />
        </div>
        <span className="mt-1.5 block text-[11px] text-slate-400">
          Issued by the Admissions Office after ₹15,000 registration or by the Administrator. Expires automatically after one submission.
        </span>
      </label>
    </div>

    <button
      type="submit"
      disabled={loading}
      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-red-600/25 disabled:opacity-50 transition-colors"
    >
      <span>{loading ? 'Verifying University ID...' : 'Verify & Open Student Form'}</span>
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  </form>
);

export default OnboardingVerifyStep;
