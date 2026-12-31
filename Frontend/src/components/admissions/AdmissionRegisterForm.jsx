import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CreditCard, FileText, ShieldCheck, Upload, UserPlus } from 'lucide-react';
import Card from '../ui/Card.jsx';

const ADMISSION_TYPE_OPTIONS = [
  { value: 'JEE', label: 'JEE', subtitle: 'JEE Main / Advanced' },
  { value: '12TH', label: 'Board Merit', subtitle: '12th Board Merit' },
  { value: 'ENTRANCE_TEST', label: 'Entrance Test', subtitle: 'University Entrance Test' },
  { value: 'MANAGEMENT', label: 'Management Quota', subtitle: 'Management Quota' },
];

const fieldClass =
  'w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500';
const labelClass = 'mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400';

const AdmissionRegisterForm = ({
  form,
  departments = [],
  registrationFeeInr = 15000,
  marksheetFile,
  aadhaarFile,
  submitting,
  canCreate,
  onChange,
  onFileChange,
  onSubmit,
  onSubmitAndPay,
}) => {
  const formCardRef = useRef(null);
  const marksheetInputRef = useRef(null);
  const aadhaarInputRef = useRef(null);
  const selectedDeptObj = departments.find((d) => d.department === form.department);
  const deptCode = selectedDeptObj?.code || '01';
  const yearPrefix = String(form.admissionYear || 2026).slice(-2).padStart(2, '0');
  const idPreview = `${yearPrefix}000${deptCode}0001`;

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.adm-form-stagger', {
          opacity: 0,
          y: 12,
          duration: 0.35,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      });
    }, formCardRef);
    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return (
    <Card ref={formCardRef} className="border-white/10 bg-white/[0.03] p-6 space-y-5">
      <div className="adm-form-stagger flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <UserPlus size={16} className="text-red-500" aria-hidden="true" />
            1. Application Creation — Admission Desk
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Select admission type (JEE, Board Merit, University Entrance Test, or Management Quota), attach documents, and submit (APPLIED). Verification and approval are required before Student ID issuance.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-right">
          <p className="text-[9px] font-black uppercase tracking-widest text-emerald-300">ID Preview Format</p>
          <p className="font-mono text-xs font-black text-white">{idPreview}…</p>
        </div>
      </div>

      <form onSubmit={(e) => onSubmit(e, 'save')} className="space-y-5">
        <div className="adm-form-stagger">
          <span className={labelClass}>Admission Type (JEE / Board Merit / University Entrance Test / Management Quota) *</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ADMISSION_TYPE_OPTIONS.map((t) => {
              const active = form.admissionType === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  disabled={!canCreate}
                  onClick={() => onChange('admissionType', t.value)}
                  className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                    active
                      ? 'border-red-500 bg-red-600/15 shadow-sm'
                      : 'border-white/10 bg-black/30 hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-black uppercase tracking-wider text-white">{t.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{t.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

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
                  {t.subtitle}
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
            <span className={labelClass}>
              {form.admissionType === 'JEE' ? 'JEE Percentile / Score' : 'Entrance / JEE Score (Optional)'}
            </span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2">
            <span className={labelClass}>Marksheet Upload (10th / 12th PDF or Image)</span>
            <input
              ref={marksheetInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              disabled={!canCreate}
              onChange={(e) => onFileChange('marksheet', e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-red-600/20 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-red-300 hover:file:bg-red-600/30"
            />
            {marksheetFile && (
              <p className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                <FileText size={13} aria-hidden="true" />
                <span className="truncate">{marksheetFile.name}</span>
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2">
            <span className={labelClass}>Aadhaar Card Upload (PDF or Image)</span>
            <input
              ref={aadhaarInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              disabled={!canCreate}
              onChange={(e) => onFileChange('aadhaar', e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-red-600/20 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-red-300 hover:file:bg-red-600/30"
            />
            {aadhaarFile && (
              <p className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                <Upload size={13} aria-hidden="true" />
                <span className="truncate">{aadhaarFile.name}</span>
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600/15 border border-red-500/30 text-red-400">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Admission Registration Fee (Pay now or after approval)
              </p>
              <p className="text-sm font-black text-white">
                INR {Number(registrationFeeInr).toLocaleString('en-IN')}.00
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!canCreate || submitting}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 px-5 py-3 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50 transition-colors"
            >
              <UserPlus size={15} aria-hidden="true" />
              <span>{submitting ? 'Saving...' : 'Save Application'}</span>
            </button>

            <button
              type="button"
              disabled={!canCreate || submitting}
              onClick={onSubmitAndPay}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-red-600/20 disabled:opacity-50 transition-colors"
            >
              <CreditCard size={15} aria-hidden="true" />
              <span>{submitting ? 'Processing...' : 'Save & Pay Now'}</span>
            </button>
          </div>
        </div>
      </form>
    </Card>
  );
};

export default AdmissionRegisterForm;
