import React from 'react';
import {
  Building2, Calendar, Droplets, FileCheck2, Globe, GraduationCap,
  Heart, Languages, MapPin, Ruler, Shield, Tag, User
} from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfilePersonalSection = ({ profile, klerpPersonal = null, bioCard = null, editAction = null }) => {
  const details = profile.details || {};
  const k = klerpPersonal || {};
  const b = bioCard || {};

  const rows = [
    { icon: User, label: 'First Name', value: k.firstName || (profile.name || '').split(/\s+/)[0] || profile.username },
    { icon: User, label: 'Middle Name', value: k.middleName },
    { icon: User, label: 'Last Name', value: k.lastName },
    { icon: Shield, label: 'Role Classification', value: profile.role },
    { icon: GraduationCap, label: 'Major Degree / Program', value: k.majorDegree || b.program || profile.department },
    { icon: Building2, label: 'Current Department', value: k.currentDepartment || profile.department },
    { icon: Calendar, label: 'Admission Date / Year', value: b.admissionDate || (profile.admissionYear ? String(profile.admissionYear) : null), mono: true },
    { icon: Tag, label: 'Regulation & Program', value: b.regulation || b.program ? `${b.regulation || 'R24'} · ${b.program || 'UG'}` : null },
    { icon: User, label: 'Gender', value: k.gender || details.gender },
    { icon: Calendar, label: 'Date of Birth', value: b.dateOfBirth || details.dateOfBirth, mono: true },
    { icon: Droplets, label: 'Blood Group', value: b.bloodGroup || details.bloodGroup },
    { icon: Ruler, label: 'Height / Weight', value: (b.heightCm || b.weightKg) ? `${b.heightCm || '—'} / ${b.weightKg || '—'}` : null },
    { icon: User, label: "Father's Name", value: k.fatherName || details.fatherName },
    { icon: User, label: "Mother's Name", value: k.motherName || details.motherName },
    { icon: User, label: 'Mother Maiden Name', value: k.motherMaidenName },
    { icon: Heart, label: 'Marital Status', value: k.maritalStatus },
    { icon: Languages, label: 'Mother Tongue', value: k.motherTongue || details.motherTongue },
    { icon: Tag, label: 'Cast / Category', value: k.castCategory || details.category },
    { icon: Shield, label: 'Identification Mark', value: k.identification },
    { icon: Shield, label: 'Disability', value: k.disability },
    { icon: MapPin, label: 'Place of Birth', value: k.placeOfBirth },
    { icon: FileCheck2, label: 'TC Status', value: k.tcStatus },
    { icon: Globe, label: 'Religion & Nationality', value: [k.religion, k.nationality || details.nationality].filter(Boolean).join(' · ') || null },
    { icon: Building2, label: 'Campus & Admission Type', value: [k.campus, k.admissionType, k.hostelStatus].filter(Boolean).join(' · ') || null },
    { icon: User, label: 'Referred By', value: k.referredBy },
  ];

  return (
    <ProfileInfoGrid
      panelId="profile-panel-personal"
      tabId="profile-tab-personal"
      title="Personal Information"
      subtitle={`Core demographic and institutional personal details for ${profile.name || profile.username}.`}
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfilePersonalSection;
