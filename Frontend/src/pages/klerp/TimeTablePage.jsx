import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, CalendarCheck, CheckCircle2, ClipboardList, Lock, RefreshCw, Users } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import Card from '../../components/ui/Card.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import UnfilledTimetableGrid from '../../components/academic/UnfilledTimetableGrid.jsx';
import { ACADEMIC_YEARS, SEMESTER_TERMS, buildTermLabel } from '../../utils/academicTerm.js';

const TimeTablePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Class Time Table';
  const { rbac, can } = useRbac();
  const role = rbac?.role || JSON.parse(localStorage.getItem('user') || '{}').role || 'STUDENT';
  const canInspectStudents = role === 'FACULTY' || role === 'ADMIN';
  const isViewOnly = !can({ module: 'TIMETABLE', action: 'CREATE' }) && !can({ module: 'TIMETABLE', action: 'EDIT' });

  const [academicYear, setAcademicYear] = useState(() => searchParams.get('year') || ACADEMIC_YEARS[0]);
  const [semesterTerm, setSemesterTerm] = useState(() => searchParams.get('sem') || SEMESTER_TERMS[0]);
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [students, setStudents] = useState([]);
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canInspectStudents) return;
    apiFetch('/api/students')
      .then((rows) => setStudents(Array.isArray(rows) ? rows : []))
      .catch(() => setStudents([]));
  }, [canInspectStudents]);

  const loadTimetable = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      if (canInspectStudents && studentIdentifier) {
        params.set('studentIdentifier', studentIdentifier);
      }
      const data = await apiFetch(`/api/academic/registrations/timetable?${params.toString()}`);
      setTimetable(data);
    } catch (err) {
      setError(err.message || 'Unable to load saved course timetable.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm, canInspectStudents, studentIdentifier]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const updateYear = (nextYear) => {
    setAcademicYear(nextYear);
    const next = new URLSearchParams(searchParams);
    next.set('year', nextYear);
    setSearchParams(next, { replace: true });
  };

  const updateSemester = (nextSem) => {
    setSemesterTerm(nextSem);
    const next = new URLSearchParams(searchParams);
    next.set('sem', nextSem);
    setSearchParams(next, { replace: true });
  };

  const savedCourses = Array.isArray(timetable?.savedCourses) ? timetable.savedCourses : [];
  const totalCredits = timetable?.totalCredits ?? savedCourses.reduce((sum, c) => sum + (c.credits || 0), 0);
  const yearOptions = timetable?.availableAcademicYears || [...ACADEMIC_YEARS, 'All Years'];
  const semesterOptions = timetable?.availableSemesters || [...SEMESTER_TERMS, 'All Semesters'];
  const termLabel = timetable?.resolvedSemester || buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Academic Schedule</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">
            Select Academic Year and Semester to view saved registered courses and weekly timetable slots.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isViewOnly && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
              <Lock size={13} /> View Only
            </span>
          )}
          <button
            type="button"
            onClick={loadTimetable}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        yearOptions={yearOptions}
        semesterOptions={semesterOptions}
        includeAll={false}
        onChangeAcademicYear={updateYear}
        onChangeSemesterTerm={updateSemester}
        onSearch={loadTimetable}
        onReset={()=>{setAcademicYear(ACADEMIC_YEARS[0]);setSemesterTerm(SEMESTER_TERMS[0]);setStudentIdentifier("");const next=new URLSearchParams(searchParams);next.delete("year");next.delete("sem");setSearchParams(next,{replace:true});}}
        extraControls={
          canInspectStudents ? (
            <label className="block min-w-[240px] flex-1">
              <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <Users size={12} className="text-red-500" aria-hidden="true" /> Student Filter (Optional)
              </span>
              <select
                value={studentIdentifier}
                onChange={(e) => setStudentIdentifier(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
              >
                <option value="" className="bg-[#101015]">All Saved Student Timetables</option>
                {students.map((s) => (
                  <option key={s.id} value={s.institutionalId || s.username} className="bg-[#101015]">
                    {s.institutionalId} — {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black uppercase tracking-wider ${
                savedCourses.length > 0
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
              }`}>
                <CalendarCheck size={14} />
                {savedCourses.length > 0
                  ? `${termLabel} · ${savedCourses.length} Saved Course(s) · ${totalCredits} Credits`
                  : `${termLabel} · No Saved Courses`}
              </span>
            </div>
          )
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
      ) : savedCourses.length === 0 ? (
        <Card className="border-white/10 bg-white/[0.03] p-8 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <ClipboardList size={20} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-black uppercase tracking-tight text-white">
                No Saved Courses for {termLabel}
              </h2>
              <p className="text-sm text-slate-400">
                {role === 'STUDENT'
                  ? 'Only saved semester course registrations appear here. Clear any fee dues, obtain Faculty fee verification, add courses, and click Save Registration in Academic Registration.'
                  : 'No saved course registrations matched the selected Academic Year and Semester filter.'}
              </p>
              {role === 'STUDENT' && (
                <Link
                  to="/portal/klerp/academic_registration?tab=Regular+Course+Registration"
                  className="mt-2 inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
                >
                  Open Academic Registration
                </Link>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <>
          <UnfilledTimetableGrid
            semester={termLabel}
            slots={timetable?.timetableSlots}
            registrations={savedCourses}
            canModify={false}
            showUnfilledHint={false}
            emptyCellLabel="—"
            title={`Saved Course Time Table · ${termLabel}`}
            subtitle={`Showing ${savedCourses.length} saved registered course(s) (${totalCredits} Credits) for ${termLabel}.`}
          />

          <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
                <BookOpen size={16} className="text-red-500" aria-hidden="true" />
                <span>Saved Registered Courses ({savedCourses.length}) · {termLabel}</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <CheckCircle2 size={14} /> {totalCredits} Total Credits
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <th className="px-4 py-3">Course Code</th>
                    <th className="px-4 py-3">Course Name</th>
                    <th className="px-4 py-3">Section</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-4 py-3">Slot &amp; Schedule</th>
                    <th className="px-4 py-3">Room / Faculty</th>
                    <th className="px-4 py-3">Year / Sem</th>
                    <th className="px-4 py-3 text-right">ERP Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {savedCourses.map((reg) => (
                    <tr key={reg.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-mono font-black text-red-400">{reg.courseCode}</td>
                      <td className="px-4 py-3.5 font-bold text-white">{reg.courseName || reg.courseCode}</td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-black text-sky-300">
                          {reg.sectionCode || 'S11'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-black text-white">{reg.credits} Cr</td>
                      <td className="px-4 py-3.5 text-slate-300">
                        <span className="font-mono font-bold text-sky-300">{reg.slotCode || '—'}</span>
                        {reg.dayPattern ? ` · ${reg.dayPattern}` : ''}
                        {reg.timeFrame ? ` (${reg.timeFrame})` : ''}
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">
                        {reg.room || 'Campus'} · {reg.instructor || 'Faculty'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-300">{reg.semester}</td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300">
                          <CheckCircle2 size={11} /> {reg.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default TimeTablePage;
