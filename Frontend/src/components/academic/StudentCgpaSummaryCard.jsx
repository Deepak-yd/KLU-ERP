import React from 'react';
import { AlertCircle, Award, BookOpen, CheckCircle2, GraduationCap } from 'lucide-react';
import Card from '../ui/Card.jsx';

const formatNum = (val, decimals = 2) => {
  if (val == null || Number.isNaN(Number(val))) return '0';
  const num = Number(val);
  return Number.isInteger(num) ? String(num) : num.toFixed(decimals).replace(/\.0+$/, '');
};

const StudentCgpaSummaryCard = ({ summary, loading = false, termLabel = 'All Years · All Semesters' }) => {
  if (loading) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-6">
        <div className="h-32 animate-pulse rounded-xl bg-white/[0.04]" />
      </Card>
    );
  }

  if (!summary) {
    return null;
  }

  const rows = Array.isArray(summary.rows) ? summary.rows : [];
  const awaitingCodes = Array.isArray(summary.resultNotYetDeclared) ? summary.resultNotYetDeclared : [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <Card className="border-white/10 bg-white/[0.04] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registered Credits</p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{formatNum(summary.registeredCredits)}</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Declared Credits</p>
          <p className="mt-1 text-2xl font-black text-sky-400 tabular-nums">{formatNum(summary.resultDeclaredCredits)}</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Obtained Credits</p>
          <p className="mt-1 text-2xl font-black text-emerald-400 tabular-nums">{formatNum(summary.obtainedCredits)}</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Awaiting Credits</p>
          <p className="mt-1 text-2xl font-black text-amber-400 tabular-nums">{formatNum(summary.resultAwaitingCredits)}</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cumulative Points</p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{formatNum(summary.cumulative)}</p>
        </Card>
        <Card className="border-sky-500/30 bg-sky-500/10 p-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-sky-300">CGPA</p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{Number(summary.cgpa || 0).toFixed(2)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 flex items-start gap-2.5">
          <AlertCircle size={16} className="mt-0.5 flex-shrink-0 text-amber-400" />
          <div>
            <p className="font-black uppercase tracking-wider text-amber-300">Result Not Yet Declared</p>
            <p className="mt-0.5 text-slate-200 font-mono">
              {awaitingCodes.length > 0 ? awaitingCodes.join(', ') : 'All registered courses declared'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 flex items-start gap-2.5">
          <GraduationCap size={16} className="mt-0.5 flex-shrink-0 text-red-400" />
          <div>
            <p className="font-black uppercase tracking-wider text-slate-300">Degree Attainment Requirements</p>
            <p className="mt-0.5 text-slate-300">{summary.degreeAttainmentRequirements}</p>
          </div>
        </div>
      </div>

      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Award size={18} className="text-red-500" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">
                Sem End Exam Result · CGPA Transcript
              </h3>
              <p className="text-[11px] text-slate-400">
                {summary.studentName} ({summary.universityId}) · Total {summary.totalItems ?? rows.length} items · {termLabel}
              </p>
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No semester end exam grades recorded for {termLabel}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Course Code</th>
                  <th className="px-4 py-3">Course Name</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Grade Point</th>
                  <th className="px-4 py-3">Credits</th>
                  <th className="px-4 py-3">Promotion</th>
                  <th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Semester</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((row) => {
                  const passed = row.promotion === 'P';
                  return (
                    <tr key={`${row.rowNumber}-${row.courseCode}`} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-slate-400">{row.rowNumber}</td>
                      <td className="px-4 py-3 font-mono font-bold text-red-400">{row.courseCode}</td>
                      <td className="px-4 py-3 font-semibold text-white">{row.courseName}</td>
                      <td className="px-4 py-3 font-black text-white">{row.grade}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-sky-300">{formatNum(row.gradePoint)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-200">{formatNum(row.credits)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                          passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
                        }`}>
                          {passed && <CheckCircle2 size={11} />}
                          {row.promotion}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">{row.regAcademicYear || '—'}</td>
                      <td className="px-4 py-3 text-slate-300">{row.regSem || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-white/10 px-6 py-3 text-[11px] text-slate-400 flex items-center gap-2">
          <BookOpen size={13} /> Zero-credit pass courses retain grade P without diluting cumulative GPA.
        </div>
      </Card>
    </div>
  );
};

export default StudentCgpaSummaryCard;
