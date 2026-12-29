import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, GraduationCap, Hash, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { apiFetch } from '../../utils/api.js';
import { buildTermLabel } from '../../utils/academicTerm.js';

const StudentAcademic = () => {
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAcademicData = useCallback(async () => {
    try {
      const username = JSON.parse(localStorage.getItem('user') || '{}').username || '';
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [profileData, courseData] = await Promise.all([
        apiFetch('/api/students/me'),
        apiFetch(`/api/lms/my-courses/${encodeURIComponent(username)}?${params.toString()}`),
      ]);
      setProfile(profileData);
      setCourses(Array.isArray(courseData) ? courseData : []);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load academic records.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadAcademicData();
    const refresh = window.setInterval(loadAcademicData, 10000);
    return () => window.clearInterval(refresh);
  }, [loadAcademicData]);

  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">
            Academic <span className="text-red-600">Records.</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Current information from your KLU ERP account
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-400">Loading academic records...</p>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            <SummaryCard icon={Hash} label="Institutional ID" value={profile?.institutionalId || 'Not available'} />
            <SummaryCard icon={GraduationCap} label="Department" value={profile?.department || 'Not provided'} />
            <SummaryCard icon={BookOpen} label="Admission year" value={profile?.admissionYear ?? 'Not provided'} />
          </div>

          <AcademicTermFilter
            academicYear={academicYear}
            semesterTerm={semesterTerm}
            onChangeAcademicYear={setAcademicYear}
            onChangeSemesterTerm={setSemesterTerm}
          />

          <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-6">
              <h3 className="flex items-center gap-3 text-sm font-black uppercase tracking-widest text-white">
                <BookOpen size={18} className="text-red-600" /> Registered &amp; Enrolled Courses ({courses.length})
              </h3>
              <span className="text-xs text-slate-400">{termLabel}</span>
            </div>
            {courses.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">No saved course enrollments match {termLabel}.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {courses.map((course) => (
                  <div key={`${course.id}-${course.courseCode || ''}-${course.semester || 'all'}`} className="flex flex-wrap items-center justify-between gap-3 p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-red-400">
                          {course.courseCode || `CRS-${course.id}`}
                        </span>
                        {course.semester && (
                          <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                            {course.semester}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-bold text-white">{course.name}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {course.instructor || 'Instructor not assigned'} · {course.credits || 3} Credits
                        {course.slotCode ? ` · Slot ${course.slotCode} (${course.dayPattern || ''} ${course.timeFrame || ''})` : ''}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-black uppercase text-emerald-300">
                      <CheckCircle2 size={12} /> {course.status || 'SAVED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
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
      <p className="mt-1 font-black">{value}</p>
    </div>
  </Card>
);

export default StudentAcademic;
