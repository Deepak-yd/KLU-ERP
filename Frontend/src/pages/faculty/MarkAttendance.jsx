import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Users, XCircle, Lock } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';

const NEXT_STATUS = {
  PRESENT: 'ABSENT',
  ABSENT: 'EXCUSED',
  EXCUSED: 'PRESENT',
};

const MarkAttendance = () => {
  const { can } = useRbac();
  const canCreateOrEdit = can({ module: 'ATTENDANCE', action: 'CREATE' }) || can({ module: 'ATTENDANCE', action: 'EDIT' });

  const [roster, setRoster] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [statuses, setStatuses] = useState({});
  const [condonations, setCondonations] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [students, conds, subs] = await Promise.all([
        apiFetch('/api/academic/attendance/roster').catch(() => []),
        apiFetch('/api/academic/condonation').catch(() => []),
        apiFetch('/api/academic/subjects').catch(() => []),
      ]);
      const list = Array.isArray(students) ? students : [];
      setRoster(list);
      setSubjects(Array.isArray(subs) ? subs : []);
      const initial = {};
      list.forEach((s) => { initial[s.institutionalId] = 'PRESENT'; });
      setStatuses(initial);
      setCondonations(Array.isArray(conds) ? conds : []);
    } catch (err) {
      setError(err.message || 'Unable to load attendance roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllPresent = () => {
    const all = {};
    roster.forEach((s) => { all[s.institutionalId] = 'PRESENT'; });
    setStatuses(all);
  };

  const submitBulk = async () => {
    setMessage('');
    setError('');
    try {
      const payload = roster.map((s) => ({
        studentInstitutionalId: s.institutionalId,
        subjectId: subjectId ? Number(subjectId) : null,
        date,
        status: statuses[s.institutionalId] || 'PRESENT',
      }));
      await apiFetch('/api/academic/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(`Saved attendance for ${payload.length} student(s) on ${date}.`);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to save bulk attendance.');
    }
  };

  const handleCondonation = async (id, approve) => {
    setError('');
    try {
      await apiFetch(`/api/academic/condonation/${id}/${approve ? 'approve' : 'reject'}`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err.message || 'Condonation action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Attendance Management</p>
          <h1 className="text-3xl font-black tracking-tight text-white">
            {canCreateOrEdit ? 'Attendance Register' : 'Attendance Roster'}
          </h1>
          <p className="text-sm text-slate-400">
            {canCreateOrEdit
              ? 'Tap a student card to toggle Present → Absent → Excused and save in bulk.'
              : 'View student attendance summaries (read-only).'}
          </p>
        </div>
        {canCreateOrEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white">
              <option value="">All / General Course</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>)}
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
            <button type="button" onClick={markAllPresent} className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-white">
              Mark All Present
            </button>
            <button type="button" onClick={submitBulk} disabled={roster.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 px-4 py-2 text-xs font-bold text-white">
              <CalendarCheck className="w-4 h-4" /> Save ({roster.length})
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
            <Lock size={13} /> View Only
          </span>
        )}
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="liquid-glass-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Users className="w-4 h-4 text-red-500" />
          <span>Student Roster</span>
        </div>
        {loading ? (
          <p className="text-xs text-slate-500">Loading students…</p>
        ) : roster.length === 0 ? (
          <p className="text-xs text-slate-500">No students found in your scope.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
            {roster.map((s) => {
              const st = statuses[s.institutionalId] || 'PRESENT';
              const tone = !canCreateOrEdit
                ? 'border-white/10 bg-black/30 text-slate-200'
                : st === 'PRESENT'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : st === 'ABSENT'
                    ? 'border-red-500/40 bg-red-500/15 text-red-300'
                    : 'border-sky-500/40 bg-sky-500/15 text-sky-300';
              return (
                <button
                  key={s.institutionalId}
                  type="button"
                  disabled={!canCreateOrEdit}
                  onClick={() => canCreateOrEdit && setStatuses((prev) => ({ ...prev, [s.institutionalId]: NEXT_STATUS[st] }))}
                  className={`rounded-xl border p-3 text-left transition-all flex items-center justify-between disabled:cursor-default ${tone}`}
                >
                  <div>
                    <div className="font-bold text-white text-xs">{s.institutionalId}</div>
                    <div className="text-[11px] text-slate-300 truncate max-w-[160px]">{s.name}</div>
                    <div className="text-[10px] text-slate-400">Overall: {s.attendancePercentage}%</div>
                  </div>
                  {canCreateOrEdit && (
                    <span className="rounded-lg bg-black/40 px-2.5 py-1 text-[10px] font-black">{st}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="liquid-glass-card p-5 space-y-3">
        <div className="text-sm font-bold text-white">Condonation Queue ({condonations.length})</div>
        {condonations.length === 0 ? (
          <p className="text-xs text-slate-500">No condonation requests.</p>
        ) : (
          <div className="space-y-2">
            {condonations.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-white">{c.studentUsername}</strong> · {c.courseCode} ({c.attendancePct}%)
                  <div className="text-slate-400">{c.reason}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-400">{c.status}</span>
                  {canCreateOrEdit && c.status === 'PENDING' && (
                    <>
                      <button type="button" onClick={() => handleCondonation(c.id, true)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">Approve</button>
                      <button type="button" onClick={() => handleCondonation(c.id, false)} className="inline-flex items-center gap-1 rounded bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold">
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MarkAttendance;
