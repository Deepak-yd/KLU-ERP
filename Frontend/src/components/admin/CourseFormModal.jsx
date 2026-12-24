import React from 'react';
import { X } from 'lucide-react';

const CourseFormModal = ({ open, editingId, form, saving, onClose, onSubmit, onChangeField }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101013] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black uppercase text-white">{editingId ? 'Edit Course' : 'Add Course'}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10" aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <input required placeholder="Course name" value={form.name} onChange={(e) => onChangeField('name', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" />
          <input placeholder="Instructor name or username" value={form.instructor} onChange={(e) => onChangeField('instructor', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Category (e.g. Engineering)" value={form.category} onChange={(e) => onChangeField('category', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" />
            <input placeholder="Complexity (e.g. Core)" value={form.complexity} onChange={(e) => onChangeField('complexity', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" />
          </div>
          <textarea rows={3} placeholder="Description" value={form.description} onChange={(e) => onChangeField('description', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold uppercase text-slate-300">Cancel</button>
            <button disabled={saving} className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2 text-xs font-black uppercase text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CourseFormModal;
