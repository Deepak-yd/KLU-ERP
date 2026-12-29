import React from 'react';
import { CreditCard, ShieldCheck, UserPlus } from 'lucide-react';
import Card from '../ui/Card.jsx';

const ADMISSION_TYPE_OPTIONS = [
  { value: 'JEE', label: 'JEE Main / Advanced' },
  { value: '12TH', label: '12th Board Merit' },
  { value: 'ENTRANCE_TEST', label: 'University Entrance Test' },
  { value: 'MANAGEMENT', label: 'Management Quota' },
];

const fieldClass =
  'w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500';
const labelClass = 'mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400';

const AdmissionRegisterForm = ({
  form,
  departments = [],
  registrationFeeInr = 15000,
  submitting,
  canCreate,
  onChange,
  onSubmit,
}) => {
  const selectedDeptObj = departments.find((d) => d.department === form.department);
  const deptCode = selectedDeptObj?.code || '01';
  const yearPrefix = String(form.admissionYear || 2026).slice(-2).padStart(2, '0');
  const idPreview = `${yearPrefix}000${deptCode}0001`;

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <UserPlus size={16} className="text-red-500" aria-hidden="true" />
            Register New Student
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Collect applicant details &amp; INR {Number(registrationFeeInr).toLocaleString('en-IN')}/- registration payment via Razorpay to generate University Register ID.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-right">
          <p className="text-[9px] font-black uppercase tracking-widest text-emerald-300">ID Preview Format</p>
          <p className="font-mono text-xs font-black text-white">{idPreview}…</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block">
            <span className={labelClass}>Student Full Name *</span>
            <input
              type="text"
              required
              disabled={!canCreate}
              value={form.applicantName}
              onChange={(e) => onChange('applicantName', e.target.value)}
              placeholder="e.g. Ananya Rao"
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Mobile Phone *</span>
            <input
              type="text"
              required
              disabled={!canCreate}
              value={form.phone}
              onChange={(e) => onChange('phone', e.target.value)}
              placeholder="e.g. 9876543210"
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Personal Email *</span>
            <input
              type="email"
              required
              disabled={!canCreate}
              value={form.email}
              onChange={(e) => onChange('email', e.target.value)}
              placeholder="student@gmail.com"
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Department (Code in ID) *</span>
            <select
              required
              disabled={!canCreate}
              value={form.department}
              onChange={(e) => onChange('department', e.target.value)}
              className={fieldClass}
            >
              {departments.map((d) => (
                <option key={d.department} value={d.department} className="bg-[#101015]">
                  {d.department} (Code: {d.code})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>Admission Year *</span>
            <input
              type="number"
              required
              min="2000"
              max="2099"
              disabled={!canCreate}
              value={form.admissionYear}
              onChange={(e) => onChange('admissionYear', e.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Admission Type *</span>
            <select
              required
              disabled={!canCreate}
              value={form.admissionType}
              onChange={(e) => onChange('admissionType', e.target.value)}
              className={fieldClass}
            >
              {ADMISSION_TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value} className="bg-[#101015]">
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={labelClass}>10th Marks / Percentage *</span>
            <input
              type="text"
              required
              disabled={!canCreate}
              value={form.tenthMarks}
              onChange={(e) => onChange('tenthMarks', e.target.value)}
              placeholder="e.g. 95.4% or 570/600"
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>12th Marks / Percentage *</span>
            <input
              type="text"
              required
              disabled={!canCreate}
              value={form.twelfthMarks}
              onChange={(e) => onChange('twelfthMarks', e.target.value)}
              placeholder="e.g. 94.2% or 942/1000"
              className={fieldClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>JEE / Entrance Score (Optional)</span>
            <input
              type="number"
              step="0.01"
              disabled={!canCreate}
              value={form.entranceScore}
              onChange={(e) => onChange('entranceScore', e.target.value)}
              placeholder="e.g. 96.5"
              className={fieldClass}
            />
          </label>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600/15 border border-red-500/30 text-red-400">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Mandatory Admission Registration Fee
              </p>
              <p className="text-sm font-black text-white">
                INR {Number(registrationFeeInr).toLocaleString('en-IN')}.00 (Razorpay Checkout)
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canCreate || submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-red-600/20 disabled:opacity-50 transition-colors"
          >
            <CreditCard size={15} aria-hidden="true" />
            <span>
              {submitting
                ? 'Creating Razorpay Order...'
                : `Pay INR ${Number(registrationFeeInr).toLocaleString('en-IN')} & Generate ID`}
            </span>
          </button>
        </div>
      </form>
    </Card>
  );
};

export default AdmissionRegisterForm;
