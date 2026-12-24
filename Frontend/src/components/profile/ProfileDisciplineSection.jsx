import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Lock, ShieldAlert,
  ShieldCheck, Unlock
} from 'lucide-react';
import Card from '../ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const SEVERITY_BADGE = {
  CRITICAL: 'border-red-500/40 bg-red-500/20 text-red-200',
  HIGH: 'border-red-500/30 bg-red-500/15 text-red-300',
  MEDIUM: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  LOW: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
};

const ProfileDisciplineSection = ({ profile, isAdmin, onRefreshProfile }) => {
  const [adminUsers, setAdminUsers] = useState([]);
  const [allIssues, setAllIssues] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('CONDUCT');
  const [severity, setSeverity] = useState('HIGH');
  const [description, setDescription] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [applySuspension, setApplySuspension] = useState(true);
  const [suspendedUntil, setSuspendedUntil] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAdminDisciplineData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [usersData, issuesData] = await Promise.all([
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/discipline'),
      ]);
      const targets = Array.isArray(usersData)
        ? usersData.filter((u) => u.username !== profile.username)
        : [];
      setAdminUsers(targets);
      setAllIssues(Array.isArray(issuesData) ? issuesData : []);
      if (!selectedUserId && targets.length > 0) {
        setSelectedUserId(String(targets[0].id));
      }
    } catch (err) {
      setError(err.message || 'Unable to load discipline records.');
    }
  }, [isAdmin, profile.username, selectedUserId]);

  useEffect(() => {
    loadAdminDisciplineData();
  }, [loadAdminDisciplineData]);

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError('Select a user first.');
      return;
    }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/admin/discipline', {
        method: 'POST',
        body: JSON.stringify({
          userId: Number(selectedUserId),
          title,
          category,
          severity,
          description,
          actionTaken,
          applySuspension,
          suspendedUntil: suspendedUntil ? `${suspendedUntil}:00` : null,
        }),
      });
      setMessage(
        applySuspension
          ? 'Discipline record logged and ERP suspension (view-only lock) applied.'
          : 'Discipline record logged.'
      );
      setTitle('');
      setDescription('');
      setActionTaken('');
      setSuspendedUntil('');
      await loadAdminDisciplineData();
      if (onRefreshProfile) await onRefreshProfile();
    } catch (err) {
      setError(err.message || 'Failed to record discipline issue.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveIssue = async (issueId) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/api/admin/discipline/${issueId}/resolve`, { method: 'POST' });
      setMessage('Discipline issue resolved and active suspension cleared if applicable.');
      await loadAdminDisciplineData();
      if (onRefreshProfile) await onRefreshProfile();
    } catch (err) {
      setError(err.message || 'Unable to resolve issue.');
    }
  };

  const handleLiftUserSuspension = async (userId) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/api/admin/discipline/users/${userId}/lift-suspension`, { method: 'POST' });
      setMessage('Suspension lifted and full package permissions restored.');
      await loadAdminDisciplineData();
      if (onRefreshProfile) await onRefreshProfile();
    } catch (err) {
      setError(err.message || 'Unable to lift suspension.');
    }
  };

  const myIssues = Array.isArray(profile.disciplineIssues) ? profile.disciplineIssues : [];
  const fieldClass =
    'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500';
  const suspendedUsers = adminUsers.filter((u) => u.suspended);

  return (
    <div
      role="tabpanel"
      id="profile-panel-discipline"
      aria-labelledby="profile-tab-discipline"
      className="space-y-6"
    >
      <Card
        className={`p-6 space-y-4 ${
          profile.suspended
            ? 'border-red-500/40 bg-red-600/10'
            : 'border-white/10 bg-white/[0.03]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl ${
                profile.suspended ? 'bg-red-600 text-white' : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              {profile.suspended ? <Lock size={20} aria-hidden="true" /> : <ShieldCheck size={20} aria-hidden="true" />}
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">
                {profile.suspended ? 'Account Suspended — View-Only ERP Lock Active' : 'Disciplinary & Conduct Standing'}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                {profile.suspended
                  ? 'All ERP edits, uploads, approvals, and submissions are currently locked. You are restricted to viewing your details.'
                  : 'Your account has zero active disciplinary locks and operates under standard package permissions.'}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
              profile.suspended
                ? 'border-red-500/40 bg-red-500/20 text-red-200'
                : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {profile.suspended ? 'Suspended · View Only' : 'Clear Standing'}
          </span>
        </div>

        {profile.suspended && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-red-500/20 pt-3 text-xs">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-300">Suspension Reason</p>
              <p className="mt-0.5 font-semibold text-white">{profile.suspensionReason || 'Disciplinary action'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-300">Issued By</p>
              <p className="mt-0.5 font-semibold text-white">{profile.suspendedBy || 'Administrator'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-300">Effective / Review</p>
              <p className="mt-0.5 font-semibold text-white tabular-nums">
                {profile.suspendedUntil ? formatDateTime(profile.suspendedUntil) : 'Until lifted by Admin'}
              </p>
            </div>
          </div>
        )}
      </Card>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-300">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="border-b border-white/10 pb-3">
          <h3 className="text-sm font-black uppercase tracking-widest text-white">
            Your Discipline History ({myIssues.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Disciplinary notices, conduct warnings, and suspension locks associated with your account.
          </p>
        </div>

        {myIssues.length === 0 ? (
          <p className="text-xs text-slate-400 py-2">No discipline issues or suspensions recorded for your account.</p>
        ) : (
          <div className="space-y-3">
            {myIssues.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {item.category} · Issued by {item.issuedBy || 'ADMIN'} on {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.MEDIUM}`}>
                      {item.severity}
                    </span>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-200">
                      {item.status}
                    </span>
                  </div>
                </div>
                {item.description && <p className="text-xs text-slate-300">{item.description}</p>}
                {item.actionTaken && (
                  <p className="text-[11px] font-semibold text-amber-300">Action: {item.actionTaken}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {isAdmin && (
        <div className="space-y-6">
          <Card className="border-red-500/25 bg-red-500/5 p-6 space-y-5">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white">
                <ShieldAlert size={18} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-white">
                  Admin Discipline &amp; ERP Suspension Control
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Log a disciplinary issue or put any user on Suspension (locks their ERP functions to view-only details).
                </p>
              </div>
            </div>

            {suspendedUsers.length > 0 && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-red-300">
                  Currently Suspended Accounts ({suspendedUsers.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {suspendedUsers.map((u) => (
                    <div key={u.id} className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-black/30 px-3 py-1.5 text-xs">
                      <span className="font-bold text-white">{u.name} ({u.username})</span>
                      <button
                        type="button"
                        onClick={() => handleLiftUserSuspension(u.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-[10px] font-black uppercase text-white"
                      >
                        <Unlock size={11} /> Lift Lock
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleIssueSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Target User *</span>
                  <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className={fieldClass}>
                    {adminUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.username} · {u.role}){u.suspended ? ' [SUSPENDED]' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Category</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldClass}>
                    <option value="CONDUCT">CONDUCT</option>
                    <option value="HOSTEL">HOSTEL</option>
                    <option value="ACADEMIC">ACADEMIC</option>
                    <option value="ATTENDANCE">ATTENDANCE</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Severity</span>
                  <select value={severity} onChange={(e) => setSeverity(e.target.value)} className={fieldClass}>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Issue Title *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Exam Malpractice / Hostel Rule Violation"
                    className={fieldClass}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Action Taken</span>
                  <input
                    value={actionTaken}
                    onChange={(e) => setActionTaken(e.target.value)}
                    placeholder="e.g. View-Only ERP Suspension"
                    className={fieldClass}
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">Reason / Details</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the incident and suspension notice..."
                  className={fieldClass}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <label className="flex items-center gap-2.5 text-xs font-bold text-red-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applySuspension}
                    onChange={(e) => setApplySuspension(e.target.checked)}
                    className="h-4 w-4 accent-red-600"
                  />
                  <span>Put User on Suspension (Lock ERP functions to View-Only details)</span>
                </label>

                {applySuspension && (
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>Until (optional):</span>
                    <input
                      type="datetime-local"
                      value={suspendedUntil}
                      onChange={(e) => setSuspendedUntil(e.target.value)}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white"
                    />
                  </label>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || adminUsers.length === 0}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50"
                >
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>{submitting ? 'Applying...' : applySuspension ? 'Record & Apply Suspension' : 'Record Issue'}</span>
                </button>
              </div>
            </form>
          </Card>

          <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h3 className="text-sm font-black uppercase tracking-widest text-white">
                All Campus Discipline Records ({allIssues.length})
              </h3>
            </div>
            {allIssues.length === 0 ? (
              <p className="text-xs text-slate-400">No campus discipline cases logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-4">User</th>
                      <th className="py-2 pr-4">Issue</th>
                      <th className="py-2 pr-4">Severity</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {allIssues.map((issue) => (
                      <tr key={issue.id}>
                        <td className="py-2.5 pr-4">
                          <div className="font-bold text-white">{issue.userName || issue.username}</div>
                          <div className="text-[11px] font-mono text-slate-400">{issue.username} · {issue.userRole}</div>
                        </td>
                        <td className="py-2.5 pr-4">
                          <div className="font-semibold text-white">{issue.title}</div>
                          <div className="text-[11px] text-slate-400">{issue.description || issue.category}</div>
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase ${SEVERITY_BADGE[issue.severity] || SEVERITY_BADGE.MEDIUM}`}>
                            {issue.severity}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-slate-300">{issue.status}</td>
                        <td className="py-2.5 pr-4">
                          {issue.status !== 'RESOLVED' ? (
                            <button
                              type="button"
                              onClick={() => handleResolveIssue(issue.id)}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-black uppercase text-white"
                            >
                              Resolve / Lift
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-400">Resolved</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProfileDisciplineSection;
