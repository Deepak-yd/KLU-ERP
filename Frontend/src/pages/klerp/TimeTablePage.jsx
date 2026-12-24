import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Plus, Lock } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { useRbac } from '../../context/RbacContext.jsx';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const TimeTablePage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'Class Time Table';
  const { can } = useRbac();
  const isScheduler = can({ module: 'TIMETABLE', action: 'CREATE' }) || can({ module: 'TIMETABLE', action: 'EDIT' });

  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ day: 'MON', time: '09:00 - 10:00', course: '', room: '' });

  const load = async () => {
    const data = await apiFetch('/api/klerp/entries/TIMETABLE').catch(() => []);
    setSlots(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const addSlot = async (e) => {
    e.preventDefault();
    await apiFetch('/api/klerp/entries/TIMETABLE', {
      method: 'POST',
      body: JSON.stringify({
        title: form.course,
        metaValue: `${form.day} · ${form.time}`,
        details: `Room: ${form.room} (${activeView})`,
      }),
    });
    setForm({ ...form, course: '', room: '' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Academic Schedule</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">Weekly timetable slots &amp; room allocations.</p>
        </div>
        {!isScheduler && (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
            <Lock size={13} /> View Only
          </span>
        )}
      </div>

      {isScheduler && (
        <form onSubmit={addSlot} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
          <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white">
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input type="text" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="Time (e.g. 09:00 - 10:00)" className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <input type="text" required value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="Course Code & Title" className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <input type="text" required value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="Room (e.g. C-304)" className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white" />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-2 text-xs font-semibold text-white">
            <Plus className="w-3.5 h-3.5" /> Publish Slot
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {DAYS.map((day) => {
          const daySlots = slots.filter((s) => (s.metaValue || '').startsWith(day));
          return (
            <div key={day} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-red-500">
                <Clock className="w-3.5 h-3.5" />
                <span>{day}</span>
              </div>
              {daySlots.length === 0 ? (
                <p className="text-[11px] text-slate-500">No slots scheduled</p>
              ) : (
                daySlots.map((s) => (
                  <div key={s.id} className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-xs space-y-1">
                    <div className="font-bold text-white">{s.title}</div>
                    <div className="text-[11px] text-slate-400">{s.metaValue}</div>
                    <div className="text-[11px] text-emerald-400">{s.details}</div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TimeTablePage;
