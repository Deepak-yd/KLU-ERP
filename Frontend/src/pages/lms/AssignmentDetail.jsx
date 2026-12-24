import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ClipboardList } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import { apiFetch } from '../../utils/api.js';

const AssignmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadAssignment = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.username) throw new Error('Your account session is missing. Sign in again.');
        const data = await apiFetch(
          `/api/lms/assignments/${encodeURIComponent(user.username)}/${encodeURIComponent(id)}`
        );
        if (active) {
          setAssignment(data);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load assignment.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAssignment();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <button
        onClick={() => navigate('/portal/lms/student/assignments')}
        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 transition-colors hover:text-red-600"
      >
        <ChevronLeft size={16} /> Back to assignments
      </button>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-slate-500">Loading assignment...</p>
      ) : assignment ? (
        <Card className="space-y-8 border-white/5 bg-white p-8 dark:bg-[#0a0a0b]">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="space-y-3">
              <Badge>{assignment.course || 'Course not assigned'}</Badge>
              <h1 className="text-3xl font-black tracking-tight">{assignment.title}</h1>
            </div>
            {assignment.status && <Badge>{assignment.status}</Badge>}
          </div>

          <div className="grid gap-5 border-y border-slate-100 py-6 dark:border-white/5 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Deadline</p>
              <p className="mt-2 font-semibold">
                {assignment.deadline ? new Date(assignment.deadline).toLocaleString() : 'Not specified'}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Priority</p>
              <p className="mt-2 font-semibold">{assignment.priority || 'Not specified'}</p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest">
              <ClipboardList size={16} className="text-red-600" /> Instructions
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">
              {assignment.description || 'No assignment instructions have been provided.'}
            </p>
          </section>

          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-white/[0.03]">
            Submission tracking is not available yet. No submission status is shown until it is stored in the database.
          </p>
        </Card>
      ) : null}
    </div>
  );
};

export default AssignmentDetail;
