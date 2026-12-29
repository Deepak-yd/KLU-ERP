import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Calendar, CalendarCheck, CheckCircle2, Lock, Users, XCircle } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import Card from '../../components/ui/Card.jsx';
import { ACADEMIC_YEARS, SEMESTER_TERMS, buildTermLabel } from '../../utils/academicTerm.js';

const NEXT_STATUS = {
  PRESENT: 'ABSENT',
  ABSENT: 'EXCUSED',
  EXCUSED: 'PRESENT',
};

const MarkAttendance = () => {
  const [searchParams] = useSearchParams();
  const { can } = useRbac();
  const canCreateOrEdit = can({ module: 'ATTENDANCE', action: 'CREATE' }) || can({ module: 'ATTENDANCE', action: 'EDIT' });

  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0]);
  const [semesterTerm, setSemesterTerm] = useState(SEMESTER_TERMS[0]);
  const [date, setDate] = useState(() => searchParams.get('date') || new Date().toISOString().slice(0, 10));

  const [facultyCourses, setFacultyCourses] = useState([]);
  const [selectedSection, setSelectedSection] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [statuses, setStatuses] = useState({});
  const [condonations, setCondonations] = useState([]);

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingSession, setLoadingSession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadCoursesAndQueue = useCallback(async () => {
    setLoadingCourses(true);
    setError('');
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [courses, conds] = await Promise.all([
        apiFetch(`/api/academic/attendance/faculty-courses?${params.toString()}`).catch(() => []),
        apiFetch('/api/academic/condonation').catch(() => []),
      ]);
      const list = Array.isArray(courses) ? courses : [];
      setFacultyCourses(list);
      setCondonations(Array.isArray(conds) ? conds : []);
      setSelectedSection((prev) => {
        if (prev && list.some((c) => c.sectionId === prev.sectionId)) {
          return list.find((c) => c.sectionId === prev.sectionId) || list[0] || null;
        }
        return list[0] || null;
      });
    } catch (err) {
      setError(err.message || 'Unable to load assigned courses.');
    } finally {
      setLoadingCourses(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadCoursesAndQueue();
  }, [loadCoursesAndQueue]);

  const loadSession = useCallback(async (section, targetDate) => {
    if (!section) {
      setSessionData(null);
      setStatuses({});
      return;
    }
    setLoadingSession(true);
    setError('');
    try {
      const params = new URLSearchParams({
        semester: section.semester,
        courseCode: section.courseCode,
        sectionCode: section.sectionCode || 'S11',
        date: targetDate,
      });
      const data = await apiFetch(`/api/academic/attendance/session?${params.toString()}`);
      setSessionData(data);
      const initial = {};
      (data?.students || []).forEach((s) => {
        initial[s.institutionalId] = s.statusForDate || 'PRESENT';
      });
      setStatuses(initial);
    } catch (err) {
      setError(err.message || 'Unable to load section attendance roster.');
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    loadSession(selectedSection, date);
  }, [selectedSection, date, loadSession]);

  const markAllPresent = () => {
    const all = {};
    (sessionData?.students || []).forEach((s) => {
      all[s.institutionalId] = 'PRESENT';
    });
    setStatuses(all);
  };

  const submitBulk = async () => {
    if (!selectedSection || !(sessionData?.students?.length > 0)) return;
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const payload = sessionData.students.map((s) => ({
        studentInstitutionalId: s.institutionalId,
        subjectId: sessionData.subjectId || selectedSection.subjectId || null,
        semester: selectedSection.semester,
        courseCode: selectedSection.courseCode,
        sectionCode: selectedSection.sectionCode,
        date,
        status: statuses[s.institutionalId] || 'PRESENT',
      }));
      await apiFetch('/api/academic/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(
        `Saved attendance for ${payload.length} student(s) in ${selectedSection.courseCode} (Section ${selectedSection.sectionCode}) on ${date}. Updated in Student Portal.`
      );
      await loadSession(selectedSection, date);
    } catch (err) {
      setError(err.message || 'Unable to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const handleCondonation = async (id, approve) => {
    setError('');
    try {
      await apiFetch(`/api/academic/condonation/${id}/${approve ? 'approve' : 'reject'}`, { method: 'POST' });
      await loadCoursesAndQueue();
    } catch (err) {
      setError(err.message || 'Condonation action failed.');
    }
  };

  const students = sessionData?.students || [];
  const presentCount = students.filter((s) => (statuses[s.institutionalId] || 'PRESENT') === 'PRESENT').length;
  const absentCount = students.filter((s) => statuses[s.institutionalId] === 'ABSENT').length;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Attendance Management</p>
          <h1 className="text-3xl font-black tracking-tight text-white">
            {canCreateOrEdit ? 'Take Course Attendance' : 'Attendance Roster'}
          </h1>
          <p className="text-sm text-slate-400">
            Select Academic Year &amp; Semester, choose your assigned Course Section, pick a date, and save student attendance.
          </p>
        </div>
        {!canCreateOrEdit && (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
            <Lock size={13} /> View Only
          </span>
        )}
      </div>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        includeAll={false}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
        extraControls={
          <>
            <label className="block min-w-[220px] flex-1 sm:flex-none sm:w-64">
              <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <BookOpen size={12} className="text-red-500" /> Registered Course ({facultyCourses.length})
              </span>
              <select
                aria-label="Select Registered Course Section"
                value={selectedSection?.sectionId || ''}
                onChange={(e) => {
                  const found = facultyCourses.find((c) => String(c.sectionId) === e.target.value);
                  if (found) setSelectedSection(found);
                }}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
              >
                {facultyCourses.length === 0 ? (
                  <option value="" className="bg-[#101015]">No courses in selected term</option>
                ) : facultyCourses.map((sec) => (
                  <option key={sec.sectionId} value={sec.sectionId} className="bg-[#101015]">
                    {sec.courseCode} · {sec.courseName} (Sec {sec.sectionCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-[180px]">
              <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <Calendar size={12} className="text-red-500" /> Session Date
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
              />
            </label>
          </>
        }
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {message}
        </div>
      )}

      <Card className="border-white/10 bg-white/[0.03] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <BookOpen size={16} className="text-red-500" />
            <span>Your Assigned Course Sections · {buildTermLabel(academicYear, semesterTerm)} ({facultyCourses.length})</span>
          </h2>
          <span className="text-xs text-slate-400">Select a section below to open attendance sheet</span>
        </div>

        {loadingCourses ? (
          <p className="text-xs text-slate-400">Loading your assigned courses...</p>
        ) : facultyCourses.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            No offered course sections are assigned to your account for {buildTermLabel(academicYear, semesterTerm)}. Ask Admin to assign sections in Manage Courses.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {facultyCourses.map((sec) => {
              const active = selectedSection?.sectionId === sec.sectionId;
              return (
                <button
                  key={sec.sectionId}
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className={`rounded-2xl border p-4 text-left transition-all space-y-1.5 ${
                    active
                      ? 'border-red-500 bg-red-600/15 shadow-lg shadow-red-600/10'
                      : 'border-white/10 bg-black/30 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-black text-red-400">{sec.courseCode}</span>
                    <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-black text-sky-300">
                      Sec {sec.sectionCode} · {sec.slotCode}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-white truncate">{sec.courseName}</p>
                  <p className="text-[11px] text-slate-400">
                    {sec.dayPattern} · {sec.timeFrame} · {sec.room}
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-emerald-300 font-semibold truncate">{sec.facultyName}</span>
                    <span className="font-mono font-bold text-white">{sec.enrolledStudentCount} Students</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {selectedSection && (
        <Card className="border-white/10 bg-white/[0.03] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
                <Users size={16} className="text-red-500" />
                <span>
                  {selectedSection.courseCode} ({selectedSection.courseName}) · Section {selectedSection.sectionCode}
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Date: <strong className="text-white">{date}</strong> · {selectedSection.semester} · Present: <strong className="text-emerald-300">{presentCount}</strong> · Absent: <strong className="text-red-300">{absentCount}</strong>
                {sessionData?.alreadyMarkedForDate && (
                  <span className="ml-2 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Saved for {date} (editable)
                  </span>
                )}
              </p>
            </div>

            {canCreateOrEdit && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={students.length === 0}
                  onClick={markAllPresent}
                  className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  disabled={students.length === 0 || saving}
                  onClick={submitBulk}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 px-4 py-2 text-xs font-black uppercase tracking-wider text-white"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {saving ? 'Saving...' : `Save Attendance (${students.length})`}
                </button>
              </div>
            )}
          </div>

          {loadingSession ? (
            <p className="text-xs text-slate-400">Loading enrolled students for Section {selectedSection.sectionCode}...</p>
          ) : students.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No students have saved registration in <strong>{selectedSection.courseCode}</strong> Section <strong>{selectedSection.sectionCode}</strong> for {selectedSection.semester} yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
              {students.map((s) => {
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
                    className={`rounded-xl border p-3.5 text-left transition-all flex items-center justify-between disabled:cursor-default ${tone}`}
                  >
                    <div>
                      <div className="font-mono font-bold text-white text-xs">{s.institutionalId}</div>
                      <div className="text-xs font-semibold text-slate-200 truncate max-w-[175px]">{s.studentName}</div>
                      <div className="text-[10px] text-slate-400">
                        {s.branch ? `${s.branch} · ` : ''}Overall: {s.overallAttendancePercentage}%
                      </div>
                    </div>
                    {canCreateOrEdit && (
                      <span className="rounded-lg bg-black/40 px-2.5 py-1 text-[10px] font-black">{st}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      )}

      <div className="liquid-glass-card p-5 space-y-3">
        <div className="text-sm font-bold text-white">Condonation Queue ({condonations.length})</div>
        {condonations.length === 0 ? (
          <p className="text-xs text-slate-500">No condonation requests.</p>
        ) : (
          <div className="space-y-2">
            {condonations.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-white">{c.studentUsername}</strong> · {c.courseCode} ({c.attendancePct}%) — {c.reason}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${c.status === 'APPROVED' ? 'text-emerald-400' : c.status === 'REJECTED' ? 'text-red-400' : 'text-amber-400'}`}>
                    {c.status}
                  </span>
                  {canCreateOrEdit && c.status === 'PENDING' && (
                    <>
                      <button type="button" onClick={() => handleCondonation(c.id, true)} className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-white font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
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
