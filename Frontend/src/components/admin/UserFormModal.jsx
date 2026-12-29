import React from 'react';
import { Package, SlidersHorizontal, X } from 'lucide-react';
import PermissionMatrixTable from './PermissionMatrixTable.jsx';

export const ADMIN_ROLES = ['ADMIN', 'STUDENT', 'FACULTY', 'WARDEN', 'ADMISSION'];
export const ROLE_LABELS = {
  ADMIN: 'ADMIN — System Administrator (Includes Admissions Desk)',
  STUDENT: 'STUDENT — Student Account',
  FACULTY: 'FACULTY — Academic Faculty',
  WARDEN: 'WARDEN — Hostel Warden',
  ADMISSION: 'ADMISSION — Dedicated Admission Desk Officer',
};

export const DEPARTMENTS = [
  'Computer Science',
  'Internet of Things (IoT)',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical',
  'Civil',
  'Business Administration',
  'Pharmacy',
  'Artificial Intelligence & Data Science',
  'Computer Science & Information Technology',
  'Information Technology',
];

const FormField = ({ label, labelClass, children }) => (
  <label className="block">
    <span className={labelClass}>{label}</span>
    {children}
  </label>
);

const UserFormModal = ({
  open,
  editingUserId,
  form,
  packages,
  selectedPackage,
  saving,
  error,
  onClose,
  onSubmit,
  onUpdateForm,
  onRoleChange,
  onPackageChange,
  onToggleOverrideFlag,
  onChangeOverrideScope,
}) => {
  if (!open) return null;

  const fieldClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900 outline-none focus:border-red-500 dark:border-white/10 dark:bg-white/5 dark:text-white';
  const labelClass = 'mb-2 block text-[9px] font-black uppercase tracking-widest text-slate-500';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4">
      <section role="dialog" aria-modal="true" className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-white/10 bg-[#101013] p-6 shadow-2xl sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight text-white">
              {editingUserId ? 'Edit User & Permissions' : 'Create User & Assign Package'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Assign a role (Admin, Student, Faculty, Warden, or Admission Desk Officer), select an access package, and optionally customize permissions.
            </p>
          </div>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-white/10" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {error && <div role="alert" className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">{error}</div>}

        <form onSubmit={onSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Full Name *" labelClass={labelClass}>
              <input required value={form.name || ''} onChange={onUpdateForm('name')} className={fieldClass} placeholder="e.g. Aarav Sharma" />
            </FormField>
            <FormField label="Role *" labelClass={labelClass}>
              <select value={form.role} onChange={onRoleChange} className={fieldClass}>
                {ADMIN_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
                ))}
              </select>
            </FormField>
            <FormField label={form.role === 'ADMIN' ? 'Username *' : 'Username / ID (blank = auto)'} labelClass={labelClass}>
              <input
                required={form.role === 'ADMIN' && !editingUserId}
                value={form.username || ''}
                onChange={onUpdateForm('username')}
                className={fieldClass}
                placeholder={
                  form.role === 'STUDENT'
                    ? 'Auto: YY000DDNNNN'
                    : form.role === 'FACULTY'
                      ? 'Auto: FACDDNNNN'
                      : form.role === 'WARDEN'
                        ? 'Auto: WRD0001'
                        : form.role === 'ADMISSION'
                          ? 'Auto: ADM0001'
                          : 'admin2'
                }
              />
            </FormField>
            <FormField label="Email" labelClass={labelClass}>
              <input type="email" value={form.email || ''} onChange={onUpdateForm('email')} className={fieldClass} placeholder="name@klu.edu.in" />
            </FormField>
            <FormField label={editingUserId ? 'New Password (optional)' : 'Password *'} labelClass={labelClass}>
              <input type="password" autoComplete="new-password" required={!editingUserId} minLength="3" value={form.password || ''} onChange={onUpdateForm('password')} className={fieldClass} placeholder="Enter password..." />
            </FormField>
            <FormField label="Phone" labelClass={labelClass}>
              <input value={form.phone || ''} onChange={onUpdateForm('phone')} className={fieldClass} placeholder="+91 ..." />
            </FormField>

            {(form.role === 'STUDENT' || form.role === 'FACULTY') && (
              <FormField label="Department *" labelClass={labelClass}>
                <select value={form.department || DEPARTMENTS[0]} onChange={onUpdateForm('department')} className={fieldClass}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </FormField>
            )}

            {form.role === 'STUDENT' && (
              <>
                <FormField label="Admission Year *" labelClass={labelClass}>
                  <input type="number" min="2000" max="2099" required value={form.admissionYear || ''} onChange={onUpdateForm('admissionYear')} className={fieldClass} />
                </FormField>
                <FormField label="Hostel Block" labelClass={labelClass}>
                  <input value={form.hostelBlock || ''} onChange={onUpdateForm('hostelBlock')} className={fieldClass} placeholder="e.g. Tulip Block" />
                </FormField>
                <FormField label="Room No" labelClass={labelClass}>
                  <input value={form.roomNumber || ''} onChange={onUpdateForm('roomNumber')} className={fieldClass} placeholder="e.g. 304" />
                </FormField>
                <FormField label="CGPA" labelClass={labelClass}>
                  <input type="number" min="0" max="10" step="0.01" value={form.cgpa || ''} onChange={onUpdateForm('cgpa')} className={fieldClass} />
                </FormField>
                <FormField label="Attendance %" labelClass={labelClass}>
                  <input type="number" min="0" max="100" value={form.attendancePercentage || ''} onChange={onUpdateForm('attendancePercentage')} className={fieldClass} />
                </FormField>
              </>
            )}

            {form.role === 'WARDEN' && (
              <FormField label="Assigned Hostel Block" labelClass={labelClass}>
                <input value={form.hostelBlock || ''} onChange={onUpdateForm('hostelBlock')} className={fieldClass} placeholder="e.g. All Blocks / Block A" />
              </FormField>
            )}

            {form.role === 'FACULTY' && (
              <>
                <FormField label="Authored Modules" labelClass={labelClass}>
                  <input type="number" min="0" value={form.authoredModules || ''} onChange={onUpdateForm('authoredModules')} className={fieldClass} />
                </FormField>
                <FormField label="Feedback Score (0–5)" labelClass={labelClass}>
                  <input type="number" min="0" max="5" step="0.01" value={form.feedbackScore || ''} onChange={onUpdateForm('feedbackScore')} className={fieldClass} />
                </FormField>
              </>
            )}

            <label className="flex items-center gap-3 self-end rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-bold text-slate-200 cursor-pointer">
              <input type="checkbox" checked={Boolean(form.active)} onChange={onUpdateForm('active')} className="h-4 w-4 accent-red-600" />
              Account Active
            </label>
          </div>

          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-white font-black uppercase text-sm tracking-wider">
                <Package size={18} className="text-red-500" />
                <span>Access Package &amp; Permissions</span>
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.customizePermissions)}
                  onChange={onUpdateForm('customizePermissions')}
                  className="h-4 w-4 accent-red-600"
                />
                <SlidersHorizontal size={14} /> Customize permissions for this user
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Package Type" labelClass={labelClass}>
                <select value={form.packageId} onChange={onPackageChange} className={fieldClass}>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} ({pkg.targetRole})
                    </option>
                  ))}
                </select>
              </FormField>
              <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                <p className="text-xs font-bold text-white">{selectedPackage?.name || 'Select a package'}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {selectedPackage?.description || 'Defines what this user can view, create, edit, upload, delete, or approve.'}
                </p>
              </div>
            </div>

            <PermissionMatrixTable
              rows={form.permissionOverrides}
              disabled={!form.customizePermissions}
              onToggleFlag={onToggleOverrideFlag}
              onChangeScope={onChangeOverrideScope}
            />

            {!form.customizePermissions && (
              <p className="text-[11px] text-slate-400">
                Showing permissions from <strong>{selectedPackage?.name}</strong>. Enable &ldquo;Customize permissions for this user&rdquo; to override individual checkboxes for this user only.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/10 pt-5 sm:flex-row">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-5 py-3 text-xs font-black uppercase tracking-widest text-slate-300">
              Cancel
            </button>
            <button disabled={saving} className="rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50">
              {saving ? 'Saving…' : editingUserId ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default UserFormModal;
