import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const StudentResults = () => {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadMarks = async () => {
      try {
        const data = await apiFetch('/api/students/me/marks');
        if (active) {
          setMarks(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load marks.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMarks();
    const refresh = window.setInterval(loadMarks, 10000);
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
            Academic <span className="text-red-600">Results.</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Published marks recorded for your account
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      <Card className="overflow-hidden border-white/5 bg-white dark:bg-[#0a0a0b]">
        <div className="flex items-center gap-3 border-b border-slate-100 p-6 dark:border-white/5">
          <Award size={18} className="text-red-600" />
          <h3 className="text-sm font-black uppercase tracking-widest">Marks ledger</h3>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading marks...</p>
        ) : marks.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No marks have been recorded for your account.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-widest text-slate-500 dark:bg-white/[0.02]">
                <tr>
                  <th className="px-6 py-4">Subject</th>
                  <th className="px-6 py-4">Course</th>
                  <th className="px-6 py-4">Marks</th>
                  <th className="px-6 py-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {marks.map((mark) => (
                  <tr key={mark.id}>
                    <td className="px-6 py-4 font-semibold">{mark.subject || 'Subject not assigned'}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{mark.course || 'Course not assigned'}</td>
                    <td className="px-6 py-4">{mark.marks ?? 'Not published'}</td>
                    <td className="px-6 py-4">{mark.grade || 'Not graded'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <BookOpen size={14} /> Results update when new marks are saved to the database.
      </p>
    </div>
  );
};

export default StudentResults;
