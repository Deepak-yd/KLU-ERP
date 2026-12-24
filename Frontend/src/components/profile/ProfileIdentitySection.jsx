import React from 'react';
import { BadgeCheck, CreditCard, FileBadge2, Hash, Package, ShieldCheck, User } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfileIdentitySection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: BadgeCheck, label: 'Institutional ID', value: profile.institutionalId || profile.username, mono: true },
    { icon: User, label: 'Portal Login Username', value: profile.username, mono: true },
    { icon: ShieldCheck, label: 'Assigned Role', value: profile.role },
    { icon: Package, label: 'Access Package', value: profile.packageName },
    { icon: Hash, label: 'Application Number', value: profile.applicationNumber, mono: true },
    { icon: Hash, label: 'Token Number', value: profile.tokenNumber, mono: true },
    { icon: CreditCard, label: 'National ID / Aadhaar', value: details.nationalIdNumber, mono: true },
    { icon: FileBadge2, label: 'PAN Number', value: details.panNumber, mono: true },
    { icon: FileBadge2, label: 'Passport Number', value: details.passportNumber, mono: true },
    { icon: BadgeCheck, label: 'ABC / Academic Bank ID', value: details.abcId, mono: true },
  ];

  return (
    <ProfileInfoGrid
      panelId="profile-panel-identity"
      tabId="profile-tab-identity"
      title="Identity Information"
      subtitle="Institutional credentials, application tokens, and government identity identifiers."
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfileIdentitySection;
