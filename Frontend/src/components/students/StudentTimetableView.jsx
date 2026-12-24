import React from 'react';
import { Clock } from 'lucide-react';
import Card from '../ui/Card.jsx';

const StudentTimetableView = ({ dossier, academicYear, semester }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student and click Search to view their Timetable.
      </Card>
    );
  }

  const s = dossier.student;
  const slots = Array.isArray(dossier.timetable) ? dossier.timetable : [];
  const enrollments = Array.isArray(dossier.enrollments) ? dossier.enrollments : [];

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
      <div className="border-b border-white/10 pb-3">
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
          <Clock size={16} className="text-red-500" aria-hidden="true" />
          <span>Student Timetable</span>
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">
          {s.name} ({s.institutionalId}) {academicYear ? `· ${academicYear}` : ''}{semester ? ` · ${semester}` : ''}
        </p>
      </div>

      {slots.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {slots.map((slot) => (
            <div key={slot.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-1 text-xs">
              <p className="font-mono font-bold text-red-400">{slot.timeFrame || 'Scheduled Slot'}</p>
              <p className="text-sm font-black text-white">{slot.title}</p>
              <p className="text-slate-400">{slot.location || 'Campus Block'}</p>
              {slot.facultyName && <p className="text-[11px] text-emerald-400">Faculty: {slot.facultyName}</p>}
            </div>
          ))}
        </div>
      ) : enrollments.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Assigned enrolled courses for this term:</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrollments.map((en) => (
              <div key={en.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                <p className="font-bold text-white">{en.courseName}</p>
                <p className="text-slate-400">{en.instructor || 'Faculty'} · {en.category || 'Course'}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400 py-3">No individual timetable slots scheduled for this student yet.</p>
      )}
    </Card>
  );
};

export default StudentTimetableView;
