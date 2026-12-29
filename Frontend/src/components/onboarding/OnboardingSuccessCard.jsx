import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';

const OnboardingSuccessCard = ({ result }) => {
  if (!result) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <CheckCircle2 size={24} />
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
            Account Activated · Single-Use Code Consumed
          </p>
          <h2 className="mt-1 text-xl font-black text-white">
            Welcome, {result.name}!
          </h2>
          <p className="mt-1 text-xs text-slate-300">{result.message}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Login Username / University ID</p>
          <p className="mt-1 font-mono text-base font-black text-red-400">{result.universityId}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Department &amp; Package</p>
          <p className="mt-1 text-sm font-bold text-white">{result.department}</p>
          <p className="text-[11px] text-slate-400">{result.packageName}</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-slate-400 flex items-center gap-2">
        <Lock size={14} className="text-red-400 flex-shrink-0" aria-hidden="true" />
        <span>
          Your verification code is now marked as used and cannot be reused. Contact your Administrator or Admissions Office if future profile unlocks are required.
        </span>
      </div>

      <Link
        to="/login"
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-4 text-xs font-black uppercase tracking-widest text-white transition-colors"
      >
        <span>Sign In to Student ERP Portal</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
};

export default OnboardingSuccessCard;
