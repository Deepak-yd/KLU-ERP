import React from 'react';
import { Briefcase, Phone, Shield, User, Users } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfileDependentsSection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: User, label: "Father's Name", value: details.fatherName },
    { icon: Briefcase, label: "Father's Occupation", value: details.fatherOccupation },
    { icon: Phone, label: "Father's Contact", value: details.fatherPhone, mono: true },
    { icon: Users, label: "Mother's Name", value: details.motherName },
    { icon: Phone, label: "Mother's Contact", value: details.motherPhone, mono: true },
    { icon: Shield, label: 'Local Guardian Name', value: details.guardianName },
    { icon: Phone, label: 'Guardian Phone', value: details.guardianPhone, mono: true },
  ];

  return (
    <ProfileInfoGrid
      panelId="profile-panel-dependents"
      tabId="profile-tab-dependents"
      title="Dependents Details"
      subtitle="Parents and local guardian details registered with university records."
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfileDependentsSection;
