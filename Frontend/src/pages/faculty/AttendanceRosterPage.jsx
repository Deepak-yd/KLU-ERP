import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import PageHeader from '../../components/ui/PageHeader.jsx';

const AttendanceRosterPage = () => {
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/academic/attendance/roster')
      .then((rows) => setRoster(Array.isArray(rows) ? rows : []))
      .catch((err) => setError(err.message || 'Unable to load attendance roster.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Attendance Overview"
        title="Attendance"
        accent="Roster."
        subtitle="View student attendance percentages in your assigned scope (read-only)."
        viewOnly
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <div className="liquid-glass-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Users className="w-4 h-4 text-red-500" />
          <span>Students ({roster.length})</span>
        </div>
        {loading ? (
          <p className="text-xs text-slate-500">Loading roster…</p>
        ) : roster.length === 0 ? (
          <p className="text-xs text-slate-500">No students found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {roster.map((s) => (
              <div key={s.institutionalId} className="rounded-xl border border-white/10 bg-black/30 p-4 flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs font-bold text-red-400">{s.institutionalId}</div>
                  <div className="text-sm font-bold text-white">{s.name}</div>
                  <div className="text-[11px] text-slate-400">{s.branch}</div>
                </div>
                <span className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-black text-emerald-400">
                  {s.attendancePercentage}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceRosterPage;
