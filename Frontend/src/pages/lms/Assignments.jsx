import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ClipboardList, ChevronRight } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { apiFetch } from '../../utils/api.js';
import { buildTermLabel } from '../../utils/academicTerm.js';

const Assignments = () => {
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAssignments = useCallback(async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (!user.username) throw new Error('Your account session is missing. Sign in again.');
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const data = await apiFetch(`/api/lms/assignments/${encodeURIComponent(user.username)}?${params.toString()}`);
      setAssignments(Array.isArray(data) ? data : []);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load assignments.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadAssignments();
    const refresh = window.setInterval(loadAssignments, 10000);
    return () => window.clearInterval(refresh);
  }, [loadAssignments]);

  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-700">
      <header className="space-y-2">
        <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">
          Course <span className="text-red-600">Assignments.</span>
        </h2>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Assignments attached to your saved &amp; enrolled courses · {termLabel}
        </p>
      </header>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}

      <Card className="overflow-hidden border-white/10 bg-white/[0.03]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 p-6">
          <h3 className="flex items-center gap-3 text-sm font-black uppercase tracking-widest text-white">
            <ClipboardList size={18} className="text-red-600" /> Assignments
          </h3>
          {!loading && <span className="text-sm text-slate-400">{assignments.length} total</span>}
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-400">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No assignments match {termLabel}.</p>
        ) : (
          <div className="divide-y divide-white/10">
            {assignments.map((assignment) => (
              <Link
                key={assignment.id}
                to={`/portal/lms/assignment/${assignment.id}`}
                className="flex flex-wrap items-center justify-between gap-5 p-6 transition-colors hover:bg-white/[0.03]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600/15 text-red-400">
                    <AlertCircle size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">{assignment.title}</h4>
                    <p className="mt-1 text-sm text-slate-400">
                      {assignment.course || 'Course not assigned'}
                      {assignment.semester ? ` · ${assignment.semester}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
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
