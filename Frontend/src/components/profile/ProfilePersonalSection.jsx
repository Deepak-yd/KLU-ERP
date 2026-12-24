import React from 'react';
import { Calendar, Droplets, Globe, GraduationCap, Languages, Shield, Tag, User } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfilePersonalSection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: User, label: 'Full Name', value: profile.name || profile.username },
    { icon: Shield, label: 'Role Classification', value: profile.role },
    { icon: GraduationCap, label: 'Department / Program', value: profile.department },
    { icon: Calendar, label: 'Admission / Joining Year', value: profile.admissionYear ? String(profile.admissionYear) : null, mono: true },
    { icon: User, label: 'Gender', value: details.gender },
    { icon: Calendar, label: 'Date of Birth', value: details.dateOfBirth, mono: true },
    { icon: Droplets, label: 'Blood Group', value: details.bloodGroup },
    { icon: Globe, label: 'Nationality', value: details.nationality },
    { icon: Languages, label: 'Mother Tongue', value: details.motherTongue },
    { icon: Tag, label: 'Category', value: details.category },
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
