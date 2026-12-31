import { useSearchParams } from 'react-router-dom';
import React, { useCallback, useEffect, useState } from 'react';
import { Award, BookOpen, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import StudentCgpaSummaryCard from '../../components/academic/StudentCgpaSummaryCard.jsx';
import { apiFetch } from '../../utils/api.js';
import { buildTermLabel, matchesYearAndSemester } from '../../utils/academicTerm.js';

const StudentResults = () => {
  const [searchParams] = useSearchParams();
  const internals=searchParams.get('tab')==='internals';
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [marks, setMarks] = useState([]);
  const [assignmentMarks,setAssignmentMarks]=useState([]);
  const [cgpaSummary, setCgpaSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMarks = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [marksData, summaryData, assessmentData] = await Promise.all([
        apiFetch(`/api/students/me/marks?${params.toString()}`),
        apiFetch(`/api/academic/cgpa-summary?${params.toString()}`).catch(() => null),
        apiFetch('/api/academic/assignments/my-results').catch(()=>[]),
      ]);
      setMarks(Array.isArray(marksData) ? marksData : []);
      setCgpaSummary(summaryData);
      setAssignmentMarks(Array.isArray(assessmentData)?assessmentData:[]);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load marks.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadMarks();
    const refresh = window.setInterval(loadMarks, 10000);
    return () => window.clearInterval(refresh);
  }, [loadMarks]);

  const termLabel = buildTermLabel(academicYear, semesterTerm);
  const filteredAssignments=assignmentMarks.filter(a=>matchesYearAndSemester(a.semester,academicYear,semesterTerm));

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-700">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">
            {internals ? "Course " : "Academic "}<span className="text-red-600">{internals?"Internals.":"Results."}</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Published marks recorded for your account · {termLabel}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      </header>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
        onSearch={loadMarks}
        onReset={()=>{setAcademicYear("All Years");setSemesterTerm("All Semesters");}}
      />

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}

      <Card className="p-6 space-y-4"><h3 className="text-lg font-bold">Assignment assessment results</h3><p className="text-sm text-slate-400">Assignment marks are separate from final exam grades.</p>
      {filteredAssignments.length===0?<p className="text-sm text-slate-400">No graded assignments for this term.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Course</th><th>Assignment</th><th>Term</th><th>Marks</th><th>Feedback</th></tr></thead><tbody>{filteredAssignments.map(a=><tr className="border-t border-white/10" key={a.assignmentId}><td className="p-2">{a.courseCode}</td><td>{a.title}</td><td>{a.semester}</td><td className="text-emerald-300 font-bold">{a.score}/{a.maxMarks}</td><td>{a.feedback}</td></tr>)}</tbody></table></div>}</Card>
      {!internals&&<><StudentCgpaSummaryCard summary={cgpaSummary} loading={loading && !cgpaSummary} termLabel={termLabel} />

      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 p-6">
          <div className="flex items-center gap-3">
            <Award size={18} className="text-red-600" />
            <h3 className="text-sm font-black uppercase tracking-widest text-white">Marks ledger</h3>
          </div>
          <span className="text-xs text-slate-400">{termLabel}</span>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-400">Loading marks...</p>
        ) : marks.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No marks recorded for {termLabel}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.02] text-[10px] uppercase tracking-widest text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-6 py-4">Course Code</th>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Course</th>
                  <th className="px-6 py-4">Year / Sem</th>
                  <th className="px-6 py-4">Marks</th>
                  <th className="px-6 py-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {marks.map((mark) => (
                  <tr key={mark.id}>
                    <td className="px-6 py-4 font-mono font-bold text-red-400">{mark.courseCode || '—'}</td>
                    <td className="px-6 py-4 font-semibold text-white">{mark.subject || 'Subject not assigned'}</td>
                    <td className="px-6 py-4 text-slate-400">{mark.course || 'Course not assigned'}</td>
                    <td className="px-6 py-4 font-mono text-slate-300">{mark.semester || '2026-27 ODD'}</td>
                    <td className="px-6 py-4 font-black text-white">{mark.marks ?? 'Not published'}</td>
                    <td className="px-6 py-4 font-black text-emerald-400">{mark.grade || 'Not graded'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card></>}
      {internals&&<p className="text-xs text-slate-400">Coursework assessment results are available here. Separate in-sem exam marks will appear when an internal marks ledger is configured.</p>}

      <p className="flex items-center gap-2 text-xs text-slate-400">
        <BookOpen size={14} /> Results update automatically when marks are saved for the selected Academic Year &amp; Semester.
      </p>
    </div>
  );
};

export default StudentResults;
