import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import PermissionMatrixTable from './PermissionMatrixTable.jsx';
import { ADMIN_ROLES } from './UserFormModal.jsx';

const PackageFormModal = ({
  open,
  editingPkg,
  form,
  saving,
  onClose,
  onSubmit,
  onUpdateField,
  onApplyPreset,
  onToggleFlag,
  onChangeScope,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4">
      <section role="dialog" aria-modal="true" className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-white/10 bg-[#101013] p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-black uppercase text-white flex items-center gap-2">
              <ShieldCheck className="text-red-500" size={20} />
              {editingPkg ? `Edit Package: ${editingPkg.name}` : 'Create Custom Access Package'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Changes to a package immediately apply to every user assigned to it (unless individually overridden).
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-[9px] font-black uppercase tracking-widest text-slate-400">Package Name *</span>
              <input required value={form.name} onChange={(e) => onUpdateField('name', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" placeholder="e.g. Lab Faculty Package" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[9px] font-black uppercase tracking-widest text-slate-400">Target Role *</span>
              <select
                disabled={Boolean(editingPkg?.systemDefault)}
                value={form.targetRole}
                onChange={(e) => onUpdateField('targetRole', e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white disabled:opacity-50"
              >
                {ADMIN_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="block sm:col-span-2 lg:col-span-1">
              <span className="mb-1.5 block text-[9px] font-black uppercase tracking-widest text-slate-400">Code (optional)</span>
              <input disabled={Boolean(editingPkg)} value={form.code} onChange={(e) => onUpdateField('code', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white disabled:opacity-50" placeholder="Auto from name" />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[9px] font-black uppercase tracking-widest text-slate-400">Description</span>
            <input value={form.description} onChange={(e) => onUpdateField('description', e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white" placeholder="Describe what users in this package can see and do..." />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2">Quick Presets:</span>
            <button type="button" onClick={() => onApplyPreset('STUDENT_VIEW')} className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[10px] font-bold text-sky-300">Student View-Only</button>
            <button type="button" onClick={() => onApplyPreset('FACULTY_EDIT')} className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold text-emerald-300">Faculty Edit + Upload</button>
            <button type="button" onClick={() => onApplyPreset('WARDEN_HOSTEL')} className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[10px] font-bold text-amber-300">Warden Hostel</button>
            <button type="button" onClick={() => onApplyPreset('ADMISSION_DESK')} className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-[10px] font-bold text-purple-300">Admission Desk</button>
            <button type="button" onClick={() => onApplyPreset('FULL')} className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold text-red-300">Full Access</button>
          </div>

          <PermissionMatrixTable
            rows={form.permissions}
            showExport
            showDescription
            onToggleFlag={onToggleFlag}
            onChangeScope={onChangeScope}
          />

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-5 py-2.5 text-xs font-bold uppercase text-slate-300">Cancel</button>
            <button disabled={saving} className="rounded-xl bg-red-600 hover:bg-red-700 px-6 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Package'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default PackageFormModal;
