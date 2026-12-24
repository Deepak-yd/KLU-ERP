import React from 'react';
import { Award, BookOpen } from 'lucide-react';
import Card from '../ui/Card.jsx';

const StudentAwardsView = ({ dossier }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student to view Awards &amp; Academic Achievements.
      </Card>
    );
  }

  const s = dossier.student;
  const enrollments = Array.isArray(dossier.enrollments) ? dossier.enrollments : [];
  const honors = [];
  if ((s.cgpa ?? 0) >= 9.0) honors.push('Dean’s Honors Standing (CGPA >= 9.0)');
  if ((s.attendancePercentage ?? 0) >= 90) honors.push('Exemplary Attendance Recognition (>= 90%)');
  if ((s.completionPercentage ?? 0) >= 75) honors.push('High Curriculum Completion Milestone');

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
      <div className="border-b border-white/10 pb-3">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
          <Award size={16} className="text-red-500" aria-hidden="true" />
          <span>Student Awards &amp; Achievements</span>
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">{s.name} ({s.institutionalId})</p>
      </div>

      {honors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {honors.map((h) => (
            <div key={h} className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 text-xs font-bold text-emerald-300">
              <Award size={18} className="flex-shrink-0" />
              <span>{h}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">No merit honors unlocked yet (CGPA &ge; 9.0 or Attendance &ge; 90% milestones).</p>
      )}

      <div className="space-y-2.5 pt-2 border-t border-white/10">
        <h4 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white">
          <BookOpen size={14} className="text-red-400" /> Enrolled Course Progress ({enrollments.length})
        </h4>
        {enrollments.length === 0 ? (
          <p className="text-xs text-slate-400">No active course enrollments recorded.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrollments.map((en) => (
              <div key={en.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs flex justify-between items-center gap-3">
                <div>
                  <p className="font-bold text-white">{en.courseName}</p>
                  <p className="text-slate-400">{en.instructor || 'Faculty'} · {en.status}</p>
                </div>
                <span className="font-mono font-black text-sky-400">{en.progress ?? 0}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};

export default StudentAwardsView;
