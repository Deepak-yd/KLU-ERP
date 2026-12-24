import React from 'react';
import { HeartHandshake, Mail, Phone, PhoneCall, UserCheck } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfileContactSection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: Mail, label: 'University Email', value: profile.email },
    { icon: Mail, label: 'Personal Email', value: details.personalEmail },
    { icon: Phone, label: 'Primary Phone', value: profile.phone, mono: true },
    { icon: PhoneCall, label: 'Alternate Phone', value: details.alternatePhone, mono: true },
    { icon: UserCheck, label: 'Emergency Contact Name', value: details.emergencyContactName },
    { icon: PhoneCall, label: 'Emergency Contact Phone', value: details.emergencyContactPhone, mono: true },
    { icon: HeartHandshake, label: 'Emergency Relation', value: details.emergencyContactRelation },
  ];

  return (
    <ProfileInfoGrid
      panelId="profile-panel-contact"
      tabId="profile-tab-contact"
      title="Contact Information"
      subtitle="Official university email, phone numbers, and emergency contact details."
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfileContactSection;
