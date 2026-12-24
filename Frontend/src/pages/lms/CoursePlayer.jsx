import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronLeft } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const CoursePlayer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadCourse = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.username) throw new Error('Your account session is missing. Sign in again.');
        const courses = await apiFetch(`/api/lms/my-courses/${encodeURIComponent(user.username)}`);
        const selectedCourse = Array.isArray(courses)
          ? courses.find((item) => String(item.id) === String(id))
          : null;
        if (!selectedCourse) throw new Error('This course is not enrolled for your account.');
        if (active) {
          setCourse(selectedCourse);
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
        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 transition-colors hover:text-red-600"
      >
        <ChevronLeft size={16} /> Back to courses
      </button>
      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500">Loading course...</p>
      ) : course ? (
        <>
          <Card className="flex items-start gap-4 border-white/5 bg-white p-8 dark:bg-[#0a0a0b]">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-600/10 text-red-600">
              <BookOpen size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight">{course.name}</h1>
              <p className="mt-2 text-sm text-slate-500">{course.instructor || 'Instructor not assigned'}</p>
            </div>
          </Card>
          <Card className="space-y-3 border-amber-500/20 bg-white p-8 dark:bg-[#0a0a0b]">
            <h2 className="font-black uppercase tracking-wide">Course materials are not available</h2>
            <p className="text-sm leading-6 text-slate-500">
              The database currently stores course and enrollment information, but the backend does
              not provide lesson content or video materials. No sample modules or playback progress
              are shown here.
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
};

export default CoursePlayer;
