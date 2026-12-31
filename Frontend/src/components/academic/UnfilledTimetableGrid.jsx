import RecordDetails from '../ui/RecordDetails.jsx';
import React from 'react';
import { Calendar, X } from 'lucide-react';
import Card from '../ui/Card.jsx';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DEFAULT_SLOTS = [
  { slotCode: 'A1', timeFrame: '09:00 - 10:00' },
  { slotCode: 'B1', timeFrame: '10:00 - 11:00' },
  { slotCode: 'C1', timeFrame: '11:15 - 12:15' },
  { slotCode: 'D1', timeFrame: '12:15 - 13:15' },
  { slotCode: 'E1', timeFrame: '14:00 - 15:00' },
  { slotCode: 'F1', timeFrame: '15:00 - 16:00' },
  { slotCode: 'G1', timeFrame: '16:00 - 17:00' },
];

const matchesDay = (dayPattern, day) => {
  if (!dayPattern) return false;
  return dayPattern
    .toUpperCase()
    .split(/[,\s/]+/)
    .includes(day);
};

const UnfilledTimetableGrid = ({
  semester,
  slots = DEFAULT_SLOTS,
  registrations = [],
  canModify,
  busyId,
  onDropCourse,
  title,
  subtitle,
  showUnfilledHint = true,
  emptyCellLabel = 'Unfilled',
}) => {
  const activeSlots = slots.length > 0 ? slots : DEFAULT_SLOTS;
  const weekendCourses = registrations.filter((r) => (r.slotCode || '').toUpperCase() === 'WEEKEND');

  const findCellRegistration = (day, slotCode) =>
    registrations.find(
      (r) =>
        (r.slotCode || '').toUpperCase() === slotCode.toUpperCase() &&
        matchesDay(r.dayPattern, day)
    );

  return (
    <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <Calendar size={16} className="text-red-500" aria-hidden="true" />
            <span>{title || `Semester Course Registration Timetable · ${semester}`}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {subtitle || 'Starts unfilled. Registering courses from the catalog below fills the corresponding timetable slots live.'}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-wider">
          {showUnfilledHint && (
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <span className="h-2.5 w-2.5 rounded border border-dashed border-white/25" /> Unfilled Slot
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded bg-emerald-500/40 border border-emerald-500" /> Scheduled Courses ({registrations.length})
          </span>
        </div>
      </div>

      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[920px] border-separate border-spacing-1.5 text-left">
          <thead>
            <tr>
              <th className="w-20 rounded-xl bg-white/[0.04] px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                Day / Slot
              </th>
              {activeSlots.map((slot) => (
                <th
                  key={slot.slotCode}
                  className="rounded-xl bg-white/[0.04] px-3 py-2.5 text-center"
                >
                  <p className="text-xs font-black text-red-400">{slot.slotCode}</p>
                  <p className="text-[10px] font-semibold text-slate-400">{slot.timeFrame}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day}>
                <td className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-3 text-xs font-black uppercase tracking-widest text-slate-300 text-center">
                  {day}
                </td>
                {activeSlots.map((slot) => {
                  const reg = findCellRegistration(day, slot.slotCode);
                  if (!reg) {
                    return (
                      <td
                        key={`${day}-${slot.slotCode}`}
                        className="h-20 rounded-xl border border-dashed border-white/10 bg-black/20 p-2 text-center align-middle"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          {emptyCellLabel}
                        </span>
                      </td>
                    );
                  }
                  return (
                    <td
                      key={`${day}-${slot.slotCode}`}
                      className="h-20 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5 align-top relative"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-mono text-[10px] font-black text-emerald-300">
                          {reg.courseCode}
                        </span>
                        {canModify && reg.status === 'DRAFT' && (
                          <button
                            type="button"
                            disabled={busyId === reg.id}
                            onClick={() => onDropCourse(reg)}
                            title={`Drop ${reg.courseCode}`}
                            aria-label={`Drop ${reg.courseCode}`}
                            className="rounded-md p-0.5 text-slate-300 hover:bg-red-600 hover:text-white disabled:opacity-40"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] font-bold text-white leading-tight line-clamp-2">
                        {reg.courseName || reg.courseCode}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-300">
                        {reg.sectionCode ? `Sec ${reg.sectionCode} · ` : ''}{reg.credits} Cr {reg.room ? `· ${reg.room}` : ''}
                      </p>
                      {reg.instructor && (
                        <p className="text-[10px] text-emerald-300 truncate">{reg.instructor}</p>
                      )}
                      <RecordDetails title={reg.courseName || reg.courseCode} compact className="mt-2" fields={[
                        {label:'Course code',value:reg.courseCode},{label:'Course name',value:reg.courseName},{label:'Section',value:reg.sectionCode},{label:'Credits',value:reg.credits},{label:'Instructor',value:reg.instructor},{label:'Day',value:day},{label:'Slot',value:slot.slotCode},{label:'Room',value:reg.room},{label:'Registration status',value:reg.status}
                      ]}/>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {weekendCourses.length > 0 && (
        <div className="border-t border-white/10 px-5 py-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">
            Weekend / Online Slots:
          </span>
          {weekendCourses.map((reg) => (
            <span
              key={reg.id}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-bold text-emerald-200"
            >
              <span>{reg.courseCode} · {reg.courseName} ({reg.credits} Cr)</span>
              {canModify && reg.status === 'DRAFT' && (
                <button
                  type="button"
                  disabled={busyId === reg.id}
                  onClick={() => onDropCourse(reg)}
                  aria-label={`Drop ${reg.courseCode}`}
                  className="rounded p-0.5 hover:bg-red-600 hover:text-white"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
};

export default UnfilledTimetableGrid;
