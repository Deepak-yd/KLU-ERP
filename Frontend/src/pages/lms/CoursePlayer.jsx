import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronLeft, FileText } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import MaterialList from '../../components/lms/MaterialList.jsx';
import { apiFetch } from '../../utils/api.js';

const CoursePlayer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadCourse = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.username) throw new Error('Your account session is missing. Sign in again.');
        const [myCourses, allCourses, courseMaterials] = await Promise.all([
          apiFetch(`/api/lms/my-courses/${encodeURIComponent(user.username)}`).catch(() => []),
          apiFetch('/api/lms/courses').catch(() => []),
          apiFetch(`/api/lms/materials?courseId=${encodeURIComponent(id)}`).catch(() => []),
        ]);
        const selectedCourse =
          (Array.isArray(myCourses) ? myCourses.find((item) => String(item.id) === String(id)) : null) ||
          (Array.isArray(allCourses) ? allCourses.find((item) => String(item.id) === String(id)) : null);
        if (!selectedCourse) throw new Error('Course record not found.');
        if (active) {
          setCourse(selectedCourse);
          setMaterials(Array.isArray(courseMaterials) ? courseMaterials : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load course.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCourse();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="space-y-8 pb-12">
      <button
        onClick={() => navigate('/portal/lms/student/courses')}
        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 transition-colors hover:text-red-500"
      >
        <ChevronLeft size={16} /> Back to courses
      </button>
      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-400">Loading course...</p>
      ) : course ? (
        <>
          <Card className="flex flex-wrap items-start justify-between gap-4 border-white/10 bg-white/[0.03] p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
                <BookOpen size={24} />
              </div>
              <div>
                <p className="font-mono text-xs font-black text-red-400">
                  {course.courseCode || `CRS-${course.id}`}
                  {course.semester ? ` · ${course.semester}` : ''}
                </p>
                <h1 className="mt-1 text-2xl font-black uppercase tracking-tight text-white">{course.name}</h1>
                <p className="mt-1.5 text-sm text-slate-400">
                  {course.instructor || 'Instructor not assigned'} · {course.credits || 3} Credits
                  {course.slotCode ? ` · Slot ${course.slotCode} (${course.dayPattern || ''} ${course.timeFrame || ''})` : ''}
                </p>
              </div>
            </div>
            {course.status && (
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-black uppercase text-emerald-300">
                {course.status}
              </span>
            )}
          </Card>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <FileText size={16} className="text-red-500" />
              Course Materials ({materials.length})
            </h2>
            {materials.length === 0 ? (
              <p className="text-sm text-slate-400">
                No faculty lecture materials or handouts have been uploaded specifically for this course yet.
              </p>
            ) : (
              <MaterialList materials={materials} onError={setError} />
            )}
          </section>
        </>
      ) : null}
    </div>
  );
};

export default CoursePlayer;
