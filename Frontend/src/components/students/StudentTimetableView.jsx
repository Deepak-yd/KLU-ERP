import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import Card from '../ui/Card.jsx';
import UnfilledTimetableGrid from '../academic/UnfilledTimetableGrid.jsx';
import { buildTermLabel, matchesYearAndSemester } from '../../utils/academicTerm.js';

const StudentTimetableView = ({ dossier, academicYear, semester }) => {
  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student and click Search to view their Timetable by Academic Year &amp; Semester.
      </Card>
    );
  }

  const s = dossier.student;
  const slots = Array.isArray(dossier.timetable) ? dossier.timetable : [];
  const enrollments = Array.isArray(dossier.enrollments) ? dossier.enrollments : [];
  const allSavedRegs = Array.isArray(dossier.courseRegistrations) ? dossier.courseRegistrations : [];
  const filteredRegs = allSavedRegs.filter((reg) =>
    matchesYearAndSemester(reg.semester, academicYear, semester)
  );
  const termLabel = buildTermLabel(academicYear, semester);

  return (
    <div className="space-y-4">
      {filteredRegs.length > 0 ? (
        <>
          <UnfilledTimetableGrid
            semester={termLabel}
            registrations={filteredRegs}
            canModify={false}
            showUnfilledHint={false}
            emptyCellLabel="—"
            title={`Student Timetable · ${s.name} (${s.institutionalId})`}
            subtitle={`${termLabel} · ${filteredRegs.length} saved registered course(s) (${filteredRegs.reduce((sum, r) => sum + (r.credits || 0), 0)} Credits)`}
          />
          <Card className="border-white/10 bg-white/[0.03] p-5 space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white">
              <CheckCircle2 size={14} className="text-emerald-400" />
              Saved Courses in Timetable ({filteredRegs.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredRegs.map((reg) => (
                <div key={reg.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-red-400">{reg.courseCode}</span>
                    <span className="font-mono text-[10px] font-bold text-emerald-300">{reg.semester}</span>
                  </div>
                  <p className="font-bold text-white">{reg.courseName || reg.courseCode}</p>
                  <p className="text-slate-400">
                    Slot {reg.slotCode || '—'} · {reg.dayPattern || ''} {reg.timeFrame || ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {reg.credits} Credits · {reg.room || 'Campus'} · {reg.instructor || 'Faculty'}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      ) : (
        <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
          <div className="border-b border-white/10 pb-3">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <Clock size={16} className="text-red-500" aria-hidden="true" />
              <span>Student Timetable</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {s.name} ({s.institutionalId}) · {termLabel}
            </p>
          </div>

          {allSavedRegs.length > 0 ? (
            <p className="text-xs text-slate-400 py-3">
              No saved course registrations match {termLabel}. Choose another Academic Year or Semester above.
            </p>
          ) : slots.length > 0 ? (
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
              <p className="text-xs text-slate-400">Assigned enrolled courses:</p>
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
            <p className="text-xs text-slate-400 py-3">No saved timetable slots recorded for this student yet.</p>
          )}
        </Card>
      )}
    </div>
  );
};

export default StudentTimetableView;
