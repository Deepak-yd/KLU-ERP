import React, { useState } from 'react';
import Card from '../ui/Card.jsx';
import ProfilePersonalSection from '../profile/ProfilePersonalSection.jsx';
import ProfileAddressSection from '../profile/ProfileAddressSection.jsx';
import ProfileContactSection from '../profile/ProfileContactSection.jsx';
import ProfileIdentitySection from '../profile/ProfileIdentitySection.jsx';
import ProfileDependentsSection from '../profile/ProfileDependentsSection.jsx';
import ProfileQualificationSection from '../profile/ProfileQualificationSection.jsx';

const SUB_TABS = [
  { id: 'personal', label: 'Personal Information' },
  { id: 'address', label: 'Address Details' },
  { id: 'contact', label: 'Contact Information' },
  { id: 'identity', label: 'Identity Information' },
  { id: 'dependents', label: 'Dependents Details' },
  { id: 'qualification', label: 'Qualification Details' },
];

const StudentProfileView = ({ dossier }) => {
  const [subTab, setSubTab] = useState('personal');

  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Search or select a student using the University ID bar above to view their profile.
      </Card>
    );
  }

  const s = dossier.student;
  const profileShape = {
    id: s.id,
    username: s.username || s.institutionalId,
    name: s.name,
    email: s.email,
    phone: s.phone,
    role: 'STUDENT',
    institutionalId: s.institutionalId,
    department: s.department,
    admissionYear: s.admissionYear,
    applicationNumber: s.applicationNumber,
    tokenNumber: s.tokenNumber,
    courseName: s.courseName,
    hostelBlock: s.hostelBlock,
    roomNumber: s.roomNumber,
    packageName: 'Student Package',
    details: dossier.extendedProfile || {},
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              subTab === t.id
                ? 'bg-red-600 text-white'
                : 'border border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'personal' && <ProfilePersonalSection profile={profileShape} />}
      {subTab === 'address' && <ProfileAddressSection profile={profileShape} />}
      {subTab === 'contact' && <ProfileContactSection profile={profileShape} />}
      {subTab === 'identity' && <ProfileIdentitySection profile={profileShape} />}
      {subTab === 'dependents' && <ProfileDependentsSection profile={profileShape} />}
      {subTab === 'qualification' && <ProfileQualificationSection profile={profileShape} />}
    </div>
  );
};

export default StudentProfileView;
