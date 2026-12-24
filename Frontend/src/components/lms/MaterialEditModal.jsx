import React from 'react';
import { X } from 'lucide-react';

const MaterialEditModal = ({ material, onChange, onClose, onSave }) => {
  if (!material) return null;

  const inputClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-red-500';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4">
      <form onSubmit={onSave} className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101013] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black uppercase text-white">Edit Material</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" aria-label="Close"><X size={18} /></button>
        </div>
        <input required value={material.title} onChange={(e) => onChange({ ...material, title: e.target.value })} className={inputClass} />
        <select value={material.materialType} onChange={(e) => onChange({ ...material, materialType: e.target.value })} className={inputClass}>
          <option value="NOTES">Notes / PDF</option>
          <option value="SYLLABUS">Syllabus</option>
          <option value="ASSIGNMENT">Assignment Brief</option>
          <option value="NOTICE">Class Notice</option>
        </select>
        <textarea rows={3} value={material.description || ''} onChange={(e) => onChange({ ...material, description: e.target.value })} className={inputClass} />
        <input placeholder="External URL" value={material.externalUrl || ''} onChange={(e) => onChange({ ...material, externalUrl: e.target.value })} className={inputClass} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-slate-300">Cancel</button>
          <button className="rounded-xl bg-red-600 px-5 py-2 text-xs font-black uppercase text-white">Save</button>
        </div>
      </form>
    </div>
  );
};

export default MaterialEditModal;
