import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarCheck, CalendarX, ClipboardCheck, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { apiFetch } from '../../utils/api.js';
import { ACADEMIC_YEARS, SEMESTER_TERMS, buildTermLabel, matchesYearAndSemester } from '../../utils/academicTerm.js';

const StudentAttendance = () => {
  const [academicYear, setAcademicYear] = useState(ACADEMIC_YEARS[0]);
  const [semesterTerm, setSemesterTerm] = useState(SEMESTER_TERMS[0]);
  const [selectedCourseCode, setSelectedCourseCode] = useState('ALL');
  const [registeredCourses, setRegisteredCourses] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAttendance = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [attData, regData] = await Promise.all([
        apiFetch(`/api/students/me/attendance?${params.toString()}`),
        apiFetch(`/api/academic/registrations/my?${params.toString()}`).catch(() => []),
      ]);
      const safeRecords = Array.isArray(attData) ? attData : [];
      const safeRegs = (Array.isArray(regData) ? regData : []).filter(
        (r) =>
          (r.status || '').toUpperCase() !== 'REJECTED'
          && matchesYearAndSemester(r.semester, academicYear, semesterTerm)
      );
      setRecords(safeRecords);
      setRegisteredCourses(safeRegs);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load attendance.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    setSelectedCourseCode('ALL');
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadAttendance();
    const refresh = window.setInterval(loadAttendance, 10000);
    return () => window.clearInterval(refresh);
  }, [loadAttendance]);

  const bySubject = useMemo(() => {
    const map = new Map();
    const fallbackTerm = buildTermLabel(academicYear, semesterTerm);

    registeredCourses.forEach((reg) => {
      const code = (reg.courseCode || 'GEN').trim().toUpperCase();
      const sec = reg.sectionCode || 'S11';
      const key = `${code}:${sec}:${reg.semester || fallbackTerm}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          courseCode: code,
          subject: reg.courseName || code,
          sectionCode: sec,
          facultyName: reg.instructor || reg.facultyUsername || 'Assigned Faculty',
          semester: reg.semester || fallbackTerm,
          regStatus: reg.status || 'SAVED',
          present: 0,
          total: 0,
        });
      }
    });

    records.forEach((record) => {
      const code = (record.courseCode || 'GEN').trim().toUpperCase();
      const name = record.subject || code || 'Course';
      const sec = record.sectionCode || 'S11';
      const existingKey = [...map.keys()].find((k) => k.startsWith(`${code}:${sec}:`) || k.startsWith(`${code}:`));
      const key = existingKey || `${code}:${sec}:${record.semester || fallbackTerm}`;
      const current = map.get(key) || {
        key,
        courseCode: code,
        subject: name,
        sectionCode: sec,
        facultyName: record.facultyName || 'Faculty',
        semester: record.semester || fallbackTerm,
        regStatus: 'RECORDED',
        present: 0,
        total: 0,
      };
      if (record.facultyName) current.facultyName = record.facultyName;
      current.total += 1;
      if (record.status === 'PRESENT' || record.status === 'LATE') current.present += 1;
      map.set(key, current);
    });

    return map;
  }, [records, registeredCourses, academicYear, semesterTerm]);

  const courseOptions = useMemo(() => {
    const seen = new Map();
    [...bySubject.values()].forEach((c) => {
      if (!seen.has(c.courseCode)) {
        seen.set(c.courseCode, c);
      }
    });
    return [...seen.values()];
  }, [bySubject]);

  const visibleRecords = useMemo(() => {
    if (!selectedCourseCode || selectedCourseCode === 'ALL') return records;
    return records.filter(
      (r) => (r.courseCode || '').trim().toUpperCase() === selectedCourseCode.trim().toUpperCase()
    );
  }, [records, selectedCourseCode]);

  const summary = useMemo(() => {
    const present = visibleRecords.filter((record) => record.status === 'PRESENT' || record.status === 'LATE').length;
    const absent = visibleRecords.filter((record) => record.status === 'ABSENT').length;
    return {
      present,
      absent,
      percentage: visibleRecords.length ? Math.round((present / visibleRecords.length) * 100) : 0,
    };
  }, [visibleRecords]);

  const visibleCourses = useMemo(() => {
    const list = [...bySubject.values()];
    if (!selectedCourseCode || selectedCourseCode === 'ALL') return list;
    return list.filter((c) => c.courseCode === selectedCourseCode);
  }, [bySubject, selectedCourseCode]);

  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-700">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">
            My <span className="text-red-600">Attendance.</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Select Academic Year &amp; Semester, then choose your Registered Course · {termLabel}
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
        onSearch={loadAttendance}
        onReset={()=>{setAcademicYear(ACADEMIC_YEARS[0]);setSemesterTerm(SEMESTER_TERMS[0]);setSelectedCourseCode("ALL");}}
        extraControls={
          <label className="block min-w-[220px] flex-1 sm:flex-none sm:w-72">
            <span className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
              <BookOpen size={12} className="text-red-500" aria-hidden="true" /> Registered Course ({courseOptions.length})
            </span>
            <select
              aria-label="Select Registered Course"
              value={selectedCourseCode}
              onChange={(e) => setSelectedCourseCode(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
            >
              <option value="ALL" className="bg-[#101015]">
                All Registered Courses ({courseOptions.length})
              </option>
              {courseOptions.map((c) => (
                <option key={c.courseCode} value={c.courseCode} className="bg-[#101015]">
                  {c.courseCode} · {c.subject} (Sec {c.sectionCode})
                </option>
              ))}
            </select>
          </label>
        }
      />

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}

      {loading ? <p className="text-sm text-slate-400">Loading attendance...</p> : (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            <SummaryCard icon={ClipboardCheck} label="Attendance rate" value={`${summary.percentage}%`} />
            <SummaryCard icon={CalendarCheck} label="Present sessions" value={summary.present} />
            <SummaryCard icon={CalendarX} label="Absent sessions" value={summary.absent} />
          </div>

          <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
            <div className="border-b border-white/10 p-5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black uppercase tracking-widest text-white">
                Registered Courses Attendance · {termLabel}
              </h3>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span>{visibleCourses.length} course(s)</span>
                {selectedCourseCode !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCourseCode('ALL')}
                    className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-white"
                  >
                    Show All Courses
                  </button>
                )}
              </div>
            </div>
            {visibleCourses.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">
                No registered courses or attendance sessions found for {termLabel}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.02] text-[10px] uppercase tracking-widest text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="px-5 py-3.5">Course Code</th>
                      <th className="px-5 py-3.5">Registered Course</th>
                      <th className="px-5 py-3.5">Section</th>
                      <th className="px-5 py-3.5">Faculty</th>
                      <th className="px-5 py-3.5">Year / Sem</th>
                      <th className="px-5 py-3.5">Present / Total</th>
                      <th className="px-5 py-3.5">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {visibleCourses.map((item) => {
                      const pct = item.total > 0 ? Math.round((item.present / item.total) * 100) : null;
                      const isSelected = selectedCourseCode === item.courseCode;
                      return (
                        <tr
                          key={item.key}
                          onClick={() => setSelectedCourseCode(isSelected ? 'ALL' : item.courseCode)}
                          className={`cursor-pointer transition-colors ${isSelected ? 'bg-red-600/10' : 'hover:bg-white/[0.02]'}`}
                        >
                          <td className="px-5 py-4 font-mono font-black text-red-400">{item.courseCode}</td>
                          <td className="px-5 py-4 font-bold text-white">{item.subject}</td>
                          <td className="px-5 py-4 font-mono text-sky-300">{item.sectionCode}</td>
                          <td className="px-5 py-4 text-slate-300">{item.facultyName}</td>
                          <td className="px-5 py-4 font-mono text-slate-300">{item.semester}</td>
                          <td className="px-5 py-4 text-white">{item.present} / {item.total}</td>
                          <td className="px-5 py-4 font-black text-emerald-400">
                            {pct != null ? `${pct}%` : 'Not marked'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {visibleRecords.length > 0 && (
            <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
              <div className="border-b border-white/10 p-5 flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-widest text-white">
                  Date-Wise Attendance Register ({visibleRecords.length} Entries)
                </h3>
                {selectedCourseCode !== 'ALL' && (
                  <span className="font-mono text-xs font-bold text-red-400">{selectedCourseCode}</span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.02] text-[10px] uppercase tracking-widest text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Course Code</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3">Section</th>
                      <th className="px-5 py-3">Faculty</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {visibleRecords.map((r) => (
                      <tr key={r.id}>
                        <td className="px-5 py-3 font-mono text-slate-300">{r.date || '—'}</td>
                        <td className="px-5 py-3 font-mono font-bold text-red-400">{r.courseCode || '—'}</td>
                        <td className="px-5 py-3 font-semibold text-white">{r.subject || '—'}</td>
                        <td className="px-5 py-3 font-mono text-sky-300">{r.sectionCode || '—'}</td>
                        <td className="px-5 py-3 text-slate-300">{r.facultyName || 'Faculty'}</td>
                        <td className="px-5 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            r.status === 'PRESENT'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : r.status === 'ABSENT'
                                ? 'bg-red-500/15 text-red-300'
                                : 'bg-sky-500/15 text-sky-300'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

const SummaryCard = ({ icon: Icon, label, value }) => (
  <Card className="flex items-center gap-4 border-white/10 bg-white/[0.03] p-6 text-white">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600/15 text-red-400">
      <Icon size={22} />
    </div>
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
  </Card>
);

export default StudentAttendance;
