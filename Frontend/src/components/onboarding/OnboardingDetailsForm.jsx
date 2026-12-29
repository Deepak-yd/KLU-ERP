import React, { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Eye, EyeOff, Lock } from 'lucide-react';

const TABS = [
  { id: 'account', label: 'Account & Password' },
  { id: 'personal', label: 'Personal' },
  { id: 'address', label: 'Address' },
  { id: 'contact', label: 'Contact' },
  { id: 'identity', label: 'Identity' },
  { id: 'dependents', label: 'Dependents' },
  { id: 'qualification', label: 'Qualification' },
];

const EXTENDED_SECTIONS = {
  personal: [
    ['gender', 'Gender', 'text', 'Female / Male / Other'],
    ['dateOfBirth', 'Date of Birth', 'date', ''],
    ['bloodGroup', 'Blood Group', 'text', 'O+, A+, B+...'],
    ['nationality', 'Nationality', 'text', 'Indian'],
    ['motherTongue', 'Mother Tongue', 'text', 'Telugu / Hindi / English'],
    ['category', 'Category', 'text', 'General / OBC / SC / ST'],
  ],
  address: [
    ['currentAddress', 'Current Address', 'text', 'Hostel / Local residence'],
    ['permanentAddress', 'Permanent Address', 'text', 'Home street address'],
    ['city', 'City', 'text', 'Vijayawada'],
    ['state', 'State', 'text', 'Andhra Pradesh'],
    ['postalCode', 'Postal / PIN Code', 'text', '520002'],
    ['country', 'Country', 'text', 'India'],
  ],
  contact: [
    ['personalEmail', 'Personal Email', 'email', 'student@example.com'],
    ['alternatePhone', 'Alternate Phone', 'text', '+91 ...'],
    ['emergencyContactName', 'Emergency Contact Name', 'text', 'Parent / Guardian name'],
    ['emergencyContactPhone', 'Emergency Contact Phone', 'text', '+91 ...'],
    ['emergencyContactRelation', 'Relation', 'text', 'Father / Mother / Guardian'],
  ],
  identity: [
    ['nationalIdNumber', 'Aadhaar / National ID', 'text', '12-digit ID'],
    ['panNumber', 'PAN Number', 'text', 'ABCDE1234F'],
    ['passportNumber', 'Passport Number', 'text', 'Optional'],
    ['abcId', 'ABC / Academic Bank ID', 'text', '12-digit ABC ID'],
  ],
  dependents: [
    ['fatherName', "Father's Name", 'text', 'Full name'],
    ['fatherOccupation', "Father's Occupation", 'text', 'Occupation'],
    ['fatherPhone', "Father's Phone", 'text', '+91 ...'],
    ['motherName', "Mother's Name", 'text', 'Full name'],
    ['motherPhone', "Mother's Phone", 'text', '+91 ...'],
    ['guardianName', 'Guardian Name', 'text', 'Optional'],
    ['guardianPhone', 'Guardian Phone', 'text', 'Optional'],
  ],
  qualification: [
    ['highestDegree', 'Enrolled Program / Degree', 'text', 'B.Tech'],
    ['specialization', 'Specialization', 'text', 'e.g. AI & Systems'],
    ['previousInstitution', 'Previous Junior College / School', 'text', 'College name'],
    ['tenthSchool', '10th School Name', 'text', 'School name'],
    ['tenthBoard', '10th Board', 'text', 'CBSE / SSC / ICSE'],
    ['tenthYear', '10th Passing Year', 'text', '2024'],
    ['tenthScore', '10th Marks / Score', 'text', '95% / 9.8 CGPA'],
    ['twelfthCollege', '12th / Intermediate College', 'text', 'College name'],
    ['twelfthBoard', '12th Board', 'text', 'BIEAP / CBSE / ISC'],
    ['twelfthYear', '12th Passing Year', 'text', '2026'],
    ['twelfthScore', '12th Marks / Score', 'text', '94.5%'],
  ],
};

const fieldClass =
  'w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500';
const labelClass = 'mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400';

const OnboardingDetailsForm = ({
  form,
  onChangeAccount,
  onChangeExtended,
  onSubmit,
  onBack,
  submitting,
  error,
}) => {
  const [activeTab, setActiveTab] = useState('account');
  const [showPassword, setShowPassword] = useState(false);

  const tabIndex = TABS.findIndex((t) => t.id === activeTab);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-[10px] font-black uppercase tracking-wider transition-colors ${
              activeTab === t.id
                ? 'bg-red-600 text-white'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs sm:text-sm text-red-300">
          {error}
        </div>
      )}

      {activeTab === 'account' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <label className="block sm:col-span-2">
            <span className={labelClass}>Full Legal Name *</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => onChangeAccount('name', e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Email Address *</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => onChangeAccount('email', e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Mobile Phone *</span>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => onChangeAccount('phone', e.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Create ERP Password * (min 6 chars)</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={form.newPassword}
                onChange={(e) => onChangeAccount('newPassword', e.target.value)}
                placeholder="Choose login password"
                className={`${fieldClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          <label className="block">
            <span className={labelClass}>Confirm Password *</span>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => onChangeAccount('confirmPassword', e.target.value)}
              placeholder="Re-enter password"
              className={fieldClass}
            />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          {EXTENDED_SECTIONS[activeTab].map(([key, label, type, placeholder]) => (
            <label key={key} className="block">
              <span className={labelClass}>{label}</span>
              <input
                type={type}
                value={form.extendedProfile[key] || ''}
                onChange={(e) => onChangeExtended(key, e.target.value)}
                placeholder={placeholder}
                className={fieldClass}
              />
            </label>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-[11px] text-amber-200 flex items-center gap-2">
        <Lock size={14} className="flex-shrink-0 text-amber-400" aria-hidden="true" />
        <span>Single-use submission: submitting locks and expires your current verification code immediately.</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/5"
          >
            Change ID
          </button>
          {tabIndex > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab(TABS[tabIndex - 1].id)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/5"
            >
              <ChevronLeft size={14} /> Previous
            </button>
          )}
          {tabIndex < TABS.length - 1 && (
            <button
              type="button"
              onClick={() => setActiveTab(TABS[tabIndex + 1].id)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10"
            >
              Next Section <ChevronRight size={14} />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-600/20 disabled:opacity-50"
        >
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{submitting ? 'Submitting Profile...' : 'Save Details & Activate Account'}</span>
        </button>
      </div>
    </form>
  );
};

export default OnboardingDetailsForm;
