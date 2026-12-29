import React, { useEffect, useState } from 'react';
import { Award, FileSpreadsheet, FileText, GraduationCap } from 'lucide-react';
import Card from '../ui/Card.jsx';
import StudentCgpaSummaryCard from '../academic/StudentCgpaSummaryCard.jsx';
import { apiFetch } from '../../utils/api.js';
import { buildTermLabel, matchesYearAndSemester } from '../../utils/academicTerm.js';

const StudentMarksView = ({ dossier, mode = 'end-exam', academicYear, semester }) => {
  const [cgpaSummary, setCgpaSummary] = useState(null);
  const institutionalId = dossier?.student?.institutionalId;

  useEffect(() => {
    if (mode !== 'cgpa' || !institutionalId) {
      setCgpaSummary(null);
      return;
    }
    const params = new URLSearchParams({ studentInstitutionalId: institutionalId });
    if (academicYear) params.set('academicYear', academicYear);
    if (semester) params.set('semester', semester);
    apiFetch(`/api/academic/cgpa-summary?${params.toString()}`)
      .then((res) => setCgpaSummary(res))
      .catch(() => setCgpaSummary(null));
  }, [mode, institutionalId, academicYear, semester]);
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student and click Search / Get to view {mode === 'cgpa' ? 'CGPA records' : mode === 'internals' ? 'internal marks' : 'exam results'}.
      </Card>
    );
  }

  const s = dossier.student;
  const allMarks = Array.isArray(dossier.marks) ? dossier.marks : [];
  const marks = allMarks.filter((m) =>
    matchesYearAndSemester(m.semester || '2026-27 ODD', academicYear, semester)
  );

  if (mode === 'cgpa') {
    const avgMarks = marks.length > 0
      ? (marks.reduce((sum, m) => sum + (m.marks || 0), 0) / marks.length).toFixed(1)
      : '—';

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-white/10 bg-white/[0.04] p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cumulative GPA</p>
            <p className="mt-1 text-3xl font-black text-sky-400 tabular-nums">{s.cgpa != null ? s.cgpa.toFixed(2) : '—'}</p>
            <p className="mt-1 text-xs text-slate-400">{s.department || 'Department'} · {s.admissionYear}</p>
          </Card>
          <Card className="border-white/10 bg-white/[0.04] p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Recorded Average</p>
            <p className="mt-1 text-3xl font-black text-white tabular-nums">{avgMarks}</p>
            <p className="mt-1 text-xs text-slate-400">{marks.length} graded subject(s)</p>
          </Card>
          <Card className="border-white/10 bg-white/[0.04] p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Active Courses</p>
            <p className="mt-1 text-3xl font-black text-emerald-400 tabular-nums">{s.activeCoursesCount ?? dossier.enrollments?.length ?? 0}</p>
            <p className="mt-1 text-xs text-slate-400">Completion: {s.completionPercentage ?? 0}%</p>
          </Card>
          <Card className="border-white/10 bg-white/[0.04] p-5">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Attendance</p>
            <p className="mt-1 text-3xl font-black text-white tabular-nums">{s.attendancePercentage != null ? `${s.attendancePercentage}%` : '—'}</p>
            <p className="mt-1 text-xs text-slate-400">University ID: {s.institutionalId}</p>
          </Card>
        </div>

        <Card className="border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <GraduationCap size={17} className="text-red-500" aria-hidden="true" />
            <span>Subject Grade Breakdown</span>
          </div>
          {marks.length === 0 ? (
            <p className="text-xs text-slate-400">No subject grades entered yet for this student.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-4">Course</th>
                    <th className="py-2 pr-4">Subject</th>
                    <th className="py-2 pr-4">Marks</th>
                    <th className="py-2 pr-4">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {marks.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 text-slate-300">{m.course || '—'}</td>
                      <td className="py-2.5 pr-4 font-bold text-white">{m.subject || '—'}</td>
                      <td className="py-2.5 pr-4 font-mono text-white tabular-nums">{m.marks ?? '—'}</td>
                      <td className="py-2.5 pr-4 font-black text-emerald-400">{m.grade || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        {cgpaSummary && (
          <StudentCgpaSummaryCard
            summary={cgpaSummary}
            termLabel={buildTermLabel(academicYear || 'All Years', semester || 'All Semesters')}
          />
        )}
      </div>
    );
  }

  const heading = mode === 'internals' ? 'Course Internals & Internal Exam Marks' : 'End Exam Result & Student Marks Info';
  const HeadingIcon = mode === 'internals' ? FileSpreadsheet : FileText;

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <HeadingIcon size={16} className="text-red-500" aria-hidden="true" />
            <span>{heading}</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {s.name} ({s.institutionalId}) {academicYear ? `· ${academicYear}` : ''} {semester ? `· ${semester}` : ''}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300">
          <Award size={14} className="text-emerald-400" aria-hidden="true" />
          CGPA: {s.cgpa != null ? s.cgpa.toFixed(2) : '—'}
        </span>
      </div>

      {marks.length === 0 ? (
        <p className="text-xs text-slate-400 py-4">No recorded exam marks available for this student yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-4">#</th>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Subject</th>
                <th className="py-2 pr-4">{mode === 'internals' ? 'Internal Component (40)' : 'Total Marks (100)'}</th>
                <th className="py-2 pr-4">Grade</th>
                <th className="py-2 pr-4">Result Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {marks.map((m, i) => {
                const score = m.marks ?? 0;
                const displayScore = mode === 'internals' ? Math.round(score * 0.4) : score;
                const passed = score >= 40;
                return (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 text-slate-400 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 pr-4 text-slate-300">{m.course || '—'}</td>
                    <td className="py-2.5 pr-4 font-bold text-white">{m.subject || '—'}</td>
                    <td className="py-2.5 pr-4 font-mono font-bold text-white tabular-nums">{displayScore}</td>
                    <td className="py-2.5 pr-4 font-black text-sky-400">{m.grade || '—'}</td>
                    <td className="py-2.5 pr-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
                      }`}>
                        {passed ? 'PASS' : 'SUPPLEMENTARY'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default StudentMarksView;
