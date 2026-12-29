import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarCheck, Download } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';
import { matchesYearAndSemester } from '../../utils/academicTerm.js';

export const downloadAttendanceCsv = (dossier) => {
  if (!dossier?.student) return;
  const s = dossier.student;
  const rows = dossier.attendance || [];
  const header = ['University ID', 'Name', 'Department', 'Subject', 'Status', 'Date'];
  const lines = rows.length > 0
    ? rows.map((r) => [s.institutionalId, s.name, s.department || '', r.subject || '', r.status || '', r.date || ''])
    : [[s.institutionalId, s.name, s.department || '', 'Overall Attendance Summary', `${s.attendancePercentage ?? 0}%`, new Date().toISOString().slice(0, 10)]];

  const csv = [header, ...lines]
    .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance_register_${s.institutionalId}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const StudentAttendanceView = ({ dossier, allowDownload = false, academicYear, semester }) => {
  const [registeredCourses, setRegisteredCourses] = useState([]);
  const [selectedCourseCode, setSelectedCourseCode] = useState('ALL');
  const studentId = dossier?.student?.id;

  useEffect(() => {
    setSelectedCourseCode('ALL');
  }, [academicYear, semester, studentId]);

  useEffect(() => {
    if (!studentId) {
      setRegisteredCourses([]);
      return;
    }
    apiFetch(`/api/academic/registrations/access/${studentId}`)
      .then((res) => {
        const list = Array.isArray(res?.registrations) ? res.registrations : [];
        setRegisteredCourses(list.filter((r) => (r.status || '').toUpperCase() !== 'REJECTED'));
      })
      .catch(() => setRegisteredCourses([]));
  }, [studentId]);

  const termCourses = useMemo(() => {
    const seen = new Map();
    registeredCourses
      .filter((r) => matchesYearAndSemester(r.semester || '2026-27 ODD', academicYear, semester))
      .forEach((r) => {
        const code = (r.courseCode || '').trim().toUpperCase();
        if (code && !seen.has(code)) {
          seen.set(code, r);
        }
      });
    (Array.isArray(dossier?.attendance) ? dossier.attendance : [])
      .filter((a) => matchesYearAndSemester(a.semester || '2026-27 ODD', academicYear, semester))
      .forEach((a) => {
        const code = (a.courseCode || '').trim().toUpperCase();
        if (code && !seen.has(code)) {
          seen.set(code, { courseCode: code, courseName: a.subject || code, sectionCode: a.sectionCode || 'S11', semester: a.semester });
        }
      });
    return [...seen.values()];
  }, [registeredCourses, dossier?.attendance, academicYear, semester]);

  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student and click Search to view their Attendance Register.
      </Card>
    );
  }

  const s = dossier.student;
  const allSessions = Array.isArray(dossier.attendance) ? dossier.attendance : [];
  const termSessions = allSessions.filter((a) =>
    matchesYearAndSemester(a.semester || '2026-27 ODD', academicYear, semester)
  );
  const sessions = selectedCourseCode === 'ALL'
    ? termSessions
    : termSessions.filter((a) => (a.courseCode || '').trim().toUpperCase() === selectedCourseCode);
  const presentCount = sessions.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
  const rate = sessions.length > 0
    ? `${((presentCount * 100) / sessions.length).toFixed(1)}%`
    : (selectedCourseCode === 'ALL' && s.attendancePercentage != null ? `${s.attendancePercentage}%` : '—');

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <CalendarCheck size={16} className="text-red-500" aria-hidden="true" />
            <span>Attendance Register</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {s.name} ({s.institutionalId}) · Overall Attendance: <strong className="text-emerald-400">{rate}</strong>
            {academicYear ? ` · ${academicYear}` : ''}{semester ? ` · ${semester}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-xs">
            <BookOpen size={14} className="text-red-400" aria-hidden="true" />
            <select
              aria-label="Filter by registered course"
              value={selectedCourseCode}
              onChange={(e) => setSelectedCourseCode(e.target.value)}
              className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-white outline-none focus:border-red-500"
            >
              <option value="ALL" className="bg-[#101015]">
                All Registered Courses ({termCourses.length})
              </option>
              {termCourses.map((c) => (
                <option key={c.courseCode} value={c.courseCode} className="bg-[#101015]">
                  {c.courseCode} · {c.courseName || c.courseCode}
                </option>
              ))}
            </select>
          </label>

          {(allowDownload || sessions.length > 0 || s.attendancePercentage != null) && (
            <button
              type="button"
              onClick={() => downloadAttendanceCsv(dossier)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white transition-colors"
            >
              <Download size={14} aria-hidden="true" />
              <span>Download Register CSV</span>
            </button>
          )}
        </div>
      </div>

      {sessions.length === 0 ? (
        <p className="text-xs text-slate-400 py-4">
          No individual attendance session logs recorded for {selectedCourseCode === 'ALL' ? 'this term' : selectedCourseCode} yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Subject</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sessions.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">{row.date || '—'}</td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-red-400">{row.courseCode || '—'}</td>
                  <td className="py-2.5 pr-4 font-bold text-white">{row.subject || '—'}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      row.status === 'PRESENT'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : row.status === 'ABSENT'
                          ? 'bg-red-500/15 text-red-300'
                          : 'bg-amber-500/15 text-amber-300'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default StudentAttendanceView;
