import React, { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Hash, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const StudentAcademic = () => {
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadAcademicData = async () => {
      try {
        const [profileData, courseData] = await Promise.all([
          apiFetch('/api/students/me'),
          apiFetch(`/api/lms/my-courses/${encodeURIComponent(JSON.parse(localStorage.getItem('user') || '{}').username || '')}`),
        ]);
        if (active) {
          setProfile(profileData);
          setCourses(Array.isArray(courseData) ? courseData : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load academic records.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAcademicData();
    const refresh = window.setInterval(loadAcademicData, 10000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900 dark:text-white">
            Academic <span className="text-red-600">Records.</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Current information from your KLU ERP account
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading academic records...</p>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            <SummaryCard icon={Hash} label="Institutional ID" value={profile?.institutionalId || 'Not available'} />
            <SummaryCard icon={GraduationCap} label="Department" value={profile?.department || 'Not provided'} />
            <SummaryCard icon={BookOpen} label="Admission year" value={profile?.admissionYear ?? 'Not provided'} />
          </div>

          <Card className="overflow-hidden border-white/5 bg-white dark:bg-[#0a0a0b]">
            <div className="border-b border-slate-100 p-6 dark:border-white/5">
              <h3 className="flex items-center gap-3 text-sm font-black uppercase tracking-widest">
                <BookOpen size={18} className="text-red-600" /> Enrolled courses
              </h3>
            </div>
            {courses.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No course enrollments are recorded for your account.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {courses.map((course) => (
                  <div key={course.id} className="flex flex-wrap items-center justify-between gap-3 p-6">
                    <div>
                      <p className="font-bold">{course.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{course.instructor || 'Instructor not assigned'}</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      {course.status || 'Status not provided'}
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
  <Card className="flex items-center gap-4 border-white/5 bg-white p-6 dark:bg-[#0a0a0b]">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600/10 text-red-600">
      <Icon size={22} />
    </div>
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-1 font-black">{value}</p>
    </div>
  </Card>
);

export default StudentAcademic;
