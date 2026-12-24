import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';

const SECTIONS = [
  {
    title: 'Personal Information',
    fields: [
      ['gender', 'Gender'],
      ['dateOfBirth', 'Date of Birth'],
      ['bloodGroup', 'Blood Group'],
      ['nationality', 'Nationality'],
      ['motherTongue', 'Mother Tongue'],
      ['category', 'Category'],
    ],
  },
  {
    title: 'Address Details',
    fields: [
      ['currentAddress', 'Current Address'],
      ['permanentAddress', 'Permanent Address'],
      ['city', 'City'],
      ['state', 'State'],
      ['postalCode', 'Postal / PIN Code'],
      ['country', 'Country'],
    ],
  },
  {
    title: 'Contact Information',
    fields: [
      ['personalEmail', 'Personal Email'],
      ['alternatePhone', 'Alternate Phone'],
      ['emergencyContactName', 'Emergency Contact Name'],
      ['emergencyContactPhone', 'Emergency Contact Phone'],
      ['emergencyContactRelation', 'Emergency Relation'],
    ],
  },
  {
    title: 'Identity Information',
    fields: [
      ['nationalIdNumber', 'National ID / Aadhaar'],
      ['panNumber', 'PAN Number'],
      ['passportNumber', 'Passport Number'],
      ['abcId', 'ABC / Academic Bank ID'],
    ],
  },
  {
    title: 'Dependents Details',
    fields: [
      ['fatherName', "Father's Name"],
      ['fatherOccupation', "Father's Occupation"],
      ['fatherPhone', "Father's Phone"],
      ['motherName', "Mother's Name"],
      ['motherPhone', "Mother's Phone"],
      ['guardianName', 'Guardian Name'],
      ['guardianPhone', 'Guardian Phone'],
    ],
  },
  {
    title: 'Qualification Details',
    fields: [
      ['highestDegree', 'Highest Degree / Program'],
      ['specialization', 'Specialization'],
      ['previousInstitution', 'Previous Institution'],
      ['tenthSchool', '10th School'],
      ['tenthBoard', '10th Board'],
      ['tenthYear', '10th Passing Year'],
      ['tenthScore', '10th Score / CGPA'],
      ['twelfthCollege', '12th College'],
      ['twelfthBoard', '12th Board'],
      ['twelfthYear', '12th Passing Year'],
      ['twelfthScore', '12th Score / %'],
    ],
  },
];

const ProfileExtendedEditModal = ({ open, userId, userLabel, initialDetails, onClose, onSaved }) => {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(initialDetails || {});
      setError('');
    }
  }, [open, initialDetails]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/api/admin/discipline/users/${userId}/extended-profile`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save extended profile details.');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-red-500';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4">
      <section role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/10 bg-[#101013] p-6 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-black uppercase tracking-tight text-white">
              Edit Profile Details · {userLabel}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Update Personal, Address, Contact, Identity, Dependents, and Qualification records.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-white/10" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          {SECTIONS.map((sec) => (
            <div key={sec.title} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-xs font-black uppercase tracking-widest text-red-400">{sec.title}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sec.fields.map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
                    <input
                      value={form[key] || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={fieldClass}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-black uppercase tracking-widest text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50">
              <Save size={14} /> {saving ? 'Saving...' : 'Save Details'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default ProfileExtendedEditModal;
