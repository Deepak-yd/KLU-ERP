import React, { useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';

const AssignmentCreateForm = ({ courses, onCreated, onError }) => {
  const [form, setForm] = useState({ title: '', description: '', courseId: '', semester: '2026-27 ODD', deadline: '', priority: 'Medium' });
  const inputClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-red-500';

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/lms/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          courseId: form.courseId ? Number(form.courseId) : null,
          semester: form.semester || '2026-27 ODD',
          deadline: form.deadline ? `${form.deadline}:00` : null,
          priority: form.priority,
          status: 'ACTIVE',
        }),
      });
      setForm({ title: '', description: '', courseId: '', semester: '2026-27 ODD', deadline: '', priority: 'Medium' });
      await onCreated();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
      <div className="flex items-center gap-2 text-white font-bold text-sm">
        <FileText size={16} className="text-red-500" />
        <span>Publish Assignment for Students</span>
      </div>
      <input required placeholder="Assignment title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
      <div className="grid grid-cols-3 gap-2">
        <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className={inputClass}>
          <option value="">General Course</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className={inputClass}>
          <option value="2026-27 ODD">2026-27 ODD</option>
          <option value="2026-27 EVEN">2026-27 EVEN</option>
          <option value="2027-28 ODD">2027-28 ODD</option>
          <option value="2027-28 EVEN">2027-28 EVEN</option>
        </select>
        <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputClass}>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
      </div>
      <input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={inputClass} />
      <textarea rows={2} placeholder="Assignment instructions" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
      <button className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-black uppercase text-white">
        <Plus size={14} /> Publish Assignment
      </button>
    </form>
  );
};

export default AssignmentCreateForm;
