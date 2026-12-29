import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ChevronRight, FileText } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import MaterialList from '../../components/lms/MaterialList.jsx';
import { apiFetch } from '../../utils/api.js';
import { useRbac } from '../../context/RbacContext.jsx';
import { buildTermLabel } from '../../utils/academicTerm.js';

const MyCourses = () => {
  const { can } = useRbac();
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canEdit = can({ module: 'LMS', action: 'EDIT' }) || can({ module: 'LMS', action: 'UPLOAD' });

  const loadCourses = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (!user.username) throw new Error('Your account session is missing. Sign in again.');
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [courseData, matData] = await Promise.all([
        apiFetch(`/api/lms/my-courses/${encodeURIComponent(user.username)}?${params.toString()}`).catch(() => []),
        apiFetch('/api/lms/materials').catch(() => []),
      ]);
      setCourses(Array.isArray(courseData) ? courseData : []);
      setMaterials(Array.isArray(matData) ? matData : []);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load courses.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadCourses();
    const refresh = window.setInterval(loadCourses, 15000);
    return () => window.clearInterval(refresh);
  }, [loadCourses]);

  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <PageHeader
        title="Courses &"
        accent="Materials."
        subtitle={`Saved registered courses and study materials uploaded by faculty · ${termLabel}`}
        viewOnly={!canEdit}
      />

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-400">Loading courses &amp; materials...</p>
      ) : (
        <>
          <section className="space-y-4">
            <h3 className="text-sm font-black uppercase tracking-widest text-white">
              Registered &amp; Enrolled Courses ({courses.length})
            </h3>
            {courses.length === 0 ? (
              <Card className="border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
                No saved registered courses or enrollments match {termLabel} yet.
              </Card>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                {courses.map((course) => (
                  <Card key={`${course.id}-${course.courseCode || ''}-${course.semester || 'all'}`} className="space-y-4 border-white/10 bg-white/[0.03] p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
                          <BookOpen size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-black text-red-400">
                            {course.courseCode || `CRS-${course.id}`}
                          </p>
                          <h4 className="text-base font-black uppercase tracking-tight text-white">{course.name}</h4>
                          <p className="mt-1 text-xs text-slate-400">
                            {course.instructor || 'Instructor not assigned'} · {course.credits || 3} Credits
                            {course.semester ? ` · ${course.semester}` : ''}
                          </p>
                          {course.slotCode && (
                            <p className="mt-1 text-xs text-slate-300">
                              Slot {course.slotCode} · {course.dayPattern} {course.timeFrame} {course.room ? `(${course.room})` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                        <CheckCircle2 size={11} /> {course.status || 'SAVED'}
                      </span>
                    </div>
                    <Link
                      to={`/portal/lms/player/${course.id}`}
                      className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white hover:bg-red-600 transition-colors"
                    >
                      View course <ChevronRight size={14} />
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <FileText size={16} className="text-red-500" /> Materials Uploaded by Faculty ({materials.length})
            </h3>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <MaterialList materials={materials} onError={setError} />
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default MyCourses;
