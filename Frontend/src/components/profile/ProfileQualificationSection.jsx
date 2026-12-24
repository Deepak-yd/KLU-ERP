import React from 'react';
import { Award, BookOpen, Building, Calendar, GraduationCap } from 'lucide-react';
import ProfileInfoGrid from './ProfileInfoGrid.jsx';

const ProfileQualificationSection = ({ profile, editAction = null }) => {
  const details = profile.details || {};
  const rows = [
    { icon: GraduationCap, label: 'Current Program / Degree', value: profile.courseName || details.highestDegree },
    { icon: BookOpen, label: 'Specialization', value: details.specialization || profile.department },
    { icon: Building, label: 'Previous Institution', value: details.previousInstitution },
    { icon: Building, label: '10th School', value: details.tenthSchool },
    { icon: Award, label: '10th Board', value: details.tenthBoard },
    { icon: Calendar, label: '10th Year & Score', value: details.tenthYear || details.tenthScore ? `${details.tenthYear || '—'} · ${details.tenthScore || '—'}` : null, mono: true },
    { icon: Building, label: '12th / Junior College', value: details.twelfthCollege },
    { icon: Award, label: '12th Board', value: details.twelfthBoard },
    { icon: Calendar, label: '12th Year & Score', value: details.twelfthYear || details.twelfthScore ? `${details.twelfthYear || '—'} · ${details.twelfthScore || '—'}` : null, mono: true },
  ];

  if (profile.role === 'FACULTY') {
    rows.push(
      { icon: BookOpen, label: 'Authored LMS Modules', value: profile.authoredModules != null ? String(profile.authoredModules) : null, mono: true },
      { icon: Award, label: 'Research Citations', value: profile.researchCitations != null ? String(profile.researchCitations) : null, mono: true },
    );
  }

  return (
    <ProfileInfoGrid
      panelId="profile-panel-qualification"
      tabId="profile-tab-qualification"
      title="Qualification Details"
      subtitle="Academic credentials, prior schooling, and enrolled / specialized qualifications."
      rows={rows}
      actions={editAction}
    />
  );
};

export default ProfileQualificationSection;
