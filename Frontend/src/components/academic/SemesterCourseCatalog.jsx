import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Lock, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import Card from '../ui/Card.jsx';

const SemesterCourseCatalog = ({
  semester,
  mode,
  offerings = [],
  registrations = [],
  canRegister,
  busyCode,
  onRegister,
  onDrop,
}) => {
  const [query, setQuery] = useState('');
  const [selectedSections, setSelectedSections] = useState({});

  const regByCode = useMemo(() => {
    const map = {};
    for (const r of registrations) {
      map[(r.courseCode || '').toUpperCase()] = r;
    }
    return map;
  }, [registrations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return offerings.filter((c) => {
      if (!q) return true;
      const sectionMatch = (c.sections || []).some(
        (s) =>
          (s.sectionCode || '').toLowerCase().includes(q) ||
          (s.facultyName || '').toLowerCase().includes(q)
      );
      return sectionMatch || [c.courseCode, c.courseName, c.department, c.slotCode, c.instructor]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [offerings, query]);

  return (
    <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <BookOpen size={16} className="text-red-500" aria-hidden="true" />
            <span>Courses Offered for {semester} · {mode} ({filtered.length})</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Choose any available Section per course. Each Section has a dedicated assigned Faculty, Slot, and Room.
          </p>
        </div>

        <label className="relative block sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search code, course name, section, faculty..."
            className="w-full rounded-xl border border-white/15 bg-black/40 py-2 pl-9 pr-3 text-xs font-semibold text-white outline-none focus:border-red-500"
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
              <th className="px-4 py-3">Course Code</th>
              <th className="px-4 py-3">Course Name</th>
              <th className="px-4 py-3">Credits</th>
              <th className="px-4 py-3">Select Section</th>
              <th className="px-4 py-3">Assigned Faculty</th>
              <th className="px-4 py-3">Slot &amp; Room</th>
              <th className="px-4 py-3 text-right">Registration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-10 text-center text-slate-400">
                  No courses offered for {semester} under {mode}.
                </td>
              </tr>
            ) : (
              filtered.map((course) => {
                const codeKey = (course.courseCode || '').toUpperCase();
                const reg = regByCode[codeKey];
                const isRegistered = Boolean(course.alreadyRegistered || reg);
                const sections = Array.isArray(course.sections) ? course.sections : [];
                const available = (section) => Boolean(section.facultyUsername) && Number(section.enrolledCount ?? 0) < Number(section.capacity ?? 0);
                const selectionKey = `${semester}:${mode}:${codeKey}`;
                const chosen = sections.find(sec => sec.sectionCode === selectedSections[selectionKey] && available(sec));
                const activeSection = reg
                  ? sections.find(sec => sec.sectionCode === reg.sectionCode)
                  : chosen || sections.find(available) || null;
                const activeSecCode = reg?.sectionCode || activeSection?.sectionCode || '';
                const effectiveFaculty = reg?.instructor || activeSection?.facultyName || 'Not allocated';
                const effectiveSlot = reg?.slotCode || activeSection?.slotCode || course.slotCode || 'A1';
                const effectiveDay = reg?.dayPattern || activeSection?.dayPattern || course.dayPattern || '';
                const effectiveTime = reg?.timeFrame || activeSection?.timeFrame || course.timeFrame || '';
                const effectiveRoom = reg?.room || activeSection?.room || course.room || '—';

                return (
                  <tr key={course.courseCode} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 font-mono font-black text-red-400">
                      {course.courseCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-white">{course.courseName}</p>
                      <p className="text-[11px] text-slate-400">
                        {course.department || 'Core'} · L-T-P {course.ltp || '3-0-0'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-black text-white tabular-nums">
                      {course.credits} Cr
                    </td>
                    <td className="px-4 py-3.5">
                      {sections.length > 0 ? (
                        <select
                          aria-label={`Select section for ${course.courseCode}`}
                          disabled={isRegistered || !canRegister || !sections.some(available)}
                          value={activeSecCode}
                          onChange={(e) =>
                            setSelectedSections((prev) => ({ ...prev, [selectionKey]: e.target.value }))
                          }
                          className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-white outline-none focus:border-red-500 disabled:opacity-60"
                        >
                          {!activeSecCode && <option value="" disabled>No available section</option>}
                          {reg?.sectionCode && !sections.some(sec => sec.sectionCode === reg.sectionCode) && <option value={reg.sectionCode}>{reg.sectionCode}</option>}
                          {sections.map((sec) => (
                            <option key={sec.sectionCode} value={sec.sectionCode} disabled={!available(sec) && sec.sectionCode !== reg?.sectionCode} className="bg-[#101015]">
                              Sec {sec.sectionCode} · {sec.facultyName || 'Unallocated'} (Slot {sec.slotCode}){!sec.facultyUsername ? ' · Faculty unassigned' : !available(sec) ? ' · Full' : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono font-bold text-slate-200">
                          {activeSecCode || 'No allocated section'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                        <UserCheck size={13} aria-hidden="true" />
                        <span>{effectiveFaculty}</span>
                      </div>
                      {activeSection?.capacity && (
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Seats: {activeSection.enrolledCount ?? 0} / {activeSection.capacity}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-black text-sky-300">
                        Slot {effectiveSlot} · {effectiveRoom}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {effectiveDay} · {effectiveTime}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {isRegistered ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300">
                            <CheckCircle2 size={11} /> {reg?.sectionCode || activeSecCode} Added
                          </span>
                          {reg?.status === 'DRAFT' && canRegister && (
                            <button
                              type="button"
                              disabled={busyCode === reg.id}
                              onClick={() => onDrop(reg)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[10px] font-black uppercase text-red-300 hover:bg-red-500/10"
                            >
                              <Trash2 size={11} /> Drop
                            </button>
                          )}
                        </div>
                      ) : canRegister && activeSection ? (
                        <button
                          type="button"
                          disabled={busyCode === course.courseCode}
                          onClick={() => onRegister(course, activeSection)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-white disabled:opacity-50"
                        >
                          <Plus size={13} />
                          <span>{busyCode === course.courseCode ? 'Adding...' : 'Register'}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400">
                          <Lock size={11} /> {canRegister ? 'No available section' : 'Locked'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default SemesterCourseCatalog;
