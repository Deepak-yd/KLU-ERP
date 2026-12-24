import React from 'react';
import { Building2, Compass, Globe, Hash, Home, MapPin } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfileAddressSection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: Home, label: 'Current / Present Address', value: details.currentAddress },
    { icon: MapPin, label: 'Permanent Address', value: details.permanentAddress },
    { icon: Compass, label: 'City / Town', value: details.city },
    { icon: MapPin, label: 'State / Province', value: details.state },
    { icon: Hash, label: 'Postal / PIN Code', value: details.postalCode, mono: true },
    { icon: Globe, label: 'Country', value: details.country },
    { icon: Building2, label: 'Residence Hall / Block', value: profile.hostelBlock || 'Unassigned' },
    { icon: Hash, label: 'Room / Cabin Number', value: profile.roomNumber, mono: true },
  ];

  return (
    <ProfileInfoGrid
      panelId="profile-panel-address"
      tabId="profile-tab-address"
      title="Address Details"
      subtitle="Verified residential, permanent, and campus residence hall address details."
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfileAddressSection;
