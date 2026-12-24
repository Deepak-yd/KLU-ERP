import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ClipboardList, ChevronRight } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import { apiFetch } from '../../utils/api.js';

const Assignments = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadAssignments = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.username) throw new Error('Your account session is missing. Sign in again.');
        const data = await apiFetch(`/api/lms/assignments/${encodeURIComponent(user.username)}`);
        if (active) {
          setAssignments(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load assignments.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAssignments();
    const refresh = window.setInterval(loadAssignments, 10000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <header className="space-y-2">
        <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900 dark:text-white">
          Course <span className="text-red-600">Assignments.</span>
        </h2>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Assignments attached to your enrolled courses
        </p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      <Card className="overflow-hidden border-white/5 bg-white dark:bg-[#0a0a0b]">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-6 dark:border-white/5">
          <h3 className="flex items-center gap-3 text-sm font-black uppercase tracking-widest">
            <ClipboardList size={18} className="text-red-600" /> Assignments
          </h3>
          {!loading && <span className="text-sm text-slate-500">{assignments.length} total</span>}
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No assignments have been recorded for your enrolled courses.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {assignments.map((assignment) => (
              <Link
                key={assignment.id}
                to={`/portal/lms/assignment/${assignment.id}`}
                className="flex flex-wrap items-center justify-between gap-5 p-6 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.02]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600/10 text-red-600">
                    <AlertCircle size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold">{assignment.title}</h4>
                    <p className="mt-1 text-sm text-slate-500">{assignment.course || 'Course not assigned'}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Due: {assignment.deadline ? new Date(assignment.deadline).toLocaleString() : 'Not specified'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {assignment.status && <Badge>{assignment.status}</Badge>}
                  <ChevronRight size={18} className="text-slate-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Assignments;
