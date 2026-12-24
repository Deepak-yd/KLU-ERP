import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const ProfileSecuritySection = ({ profile }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.trim().length < 3) {
      setError('New password must be at least 3 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch('/api/profile/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(response?.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 pr-11 text-sm font-semibold text-white outline-none focus:border-red-500 transition-colors';

  return (
    <div
      role="tabpanel"
      id="profile-panel-security"
      aria-labelledby="profile-tab-security"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      <Card className="lg:col-span-5 border-white/10 bg-white/[0.03] p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white">Security Posture</h3>
            <p className="mt-0.5 text-xs text-slate-400">Account verification and login protection status.</p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <span className="text-slate-400 font-semibold">Login Username</span>
            <strong className="font-mono text-white">{profile.username}</strong>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <span className="text-slate-400 font-semibold">Account State</span>
            <strong className={profile.active ? 'text-emerald-400' : 'text-red-400'}>
              {profile.active ? 'ACTIVE' : 'DEACTIVATED'}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <span className="text-slate-400 font-semibold">Multi-Factor Auth (MFA)</span>
            <strong className="text-white">{profile.mfaEnabled ? 'Enabled' : 'Credential Sign-In'}</strong>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <span className="text-slate-400 font-semibold">Authority Tier</span>
            <strong className="text-white">{profile.role}</strong>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-[11px] text-slate-400 flex items-start gap-2">
          <Lock size={14} className="mt-0.5 flex-shrink-0 text-red-400" aria-hidden="true" />
          <span>Role, institutional ID, residence hall assignment, and package permissions can only be modified by an Administrator.</span>
        </div>
      </Card>

      <Card className="lg:col-span-7 border-white/10 bg-white/[0.03] p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
            <KeyRound size={20} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white">Change Password</h3>
            <p className="mt-0.5 text-xs text-slate-400">Update your ERP sign-in password securely.</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="profile-current-password" className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              Current Password
            </label>
            <div className="relative">
              <input
                id="profile-current-password"
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
                placeholder="Enter current password"
              />
              <button
                type="button"
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowCurrent((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-new-password" className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                New Password
              </label>
              <div className="relative">
                <input
                  id="profile-new-password"
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={3}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNew((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="profile-confirm-password" className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Confirm New Password
              </label>
              <input
                id="profile-confirm-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={3}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white outline-none focus:border-red-500 transition-colors"
                placeholder="Re-enter new password"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-colors disabled:opacity-50"
            >
              <KeyRound size={14} aria-hidden="true" />
              <span>{saving ? 'Updating Password...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default ProfileSecuritySection;
