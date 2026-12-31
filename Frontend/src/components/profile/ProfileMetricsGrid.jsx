import React from 'react';
import {
  Award, BookOpen, Building2, CalendarCheck, ClipboardCheck,
  GraduationCap, Layers, Package, QrCode, Users, Wallet
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const StatTile = ({ icon: Icon, label, value, detail, tone = 'text-red-400' }) => (
  <Card className="border-white/10 bg-white/[0.04] p-5 flex items-start justify-between gap-4">
    <div className="min-w-0 space-y-1">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
      <p className="text-2xl font-black tracking-tight text-white tabular-nums break-words">{value}</p>
      {detail && <p className="text-xs text-slate-400 break-words">{detail}</p>}
    </div>
    <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 ${tone}`}>
      <Icon size={20} aria-hidden="true" />
    </div>
  </Card>
);

const ProfileMetricsGrid = ({ profile, moduleCount }) => {
  const role = profile.role;

  if(role==='ADMISSION')return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><StatTile icon={Package} label="Assigned modules" value={moduleCount}/><StatTile icon={Users} label="Office" value="Admissions"/></div>;
  if (role === 'STUDENT') {
    const feeValue = profile.feeDue == null ? 'INR 0' : `INR ${Number(profile.feeDue).toLocaleString('en-IN')}`;
    const attValue = profile.attendancePercentage == null ? '—' : `${profile.attendancePercentage}%`;
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          icon={GraduationCap}
          label="Cumulative GPA"
          value={profile.cgpa != null ? profile.cgpa.toFixed(2) : '—'}
          detail={profile.admissionYear ? `Batch ${profile.admissionYear}` : 'Academic Record'}
          tone="text-sky-400"
        />
        <StatTile
          icon={CalendarCheck}
          label="Attendance"
          value={attValue}
          detail={profile.attendancePercentage != null && profile.attendancePercentage >= 75 ? 'Eligible for Hall Ticket' : 'Minimum 75% required'}
          tone="text-emerald-400"
        />
        <StatTile
          icon={Wallet}
          label="Fee Balance"
          value={feeValue}
          detail={profile.feeDue > 0 ? 'Pending clearance' : 'All dues cleared'}
          tone={profile.feeDue > 0 ? 'text-amber-400' : 'text-emerald-400'}
        />
        <StatTile
          icon={Building2}
          label="Hall Allocation"
          value={profile.hostelBlock || 'Day Scholar'}
          detail={profile.roomNumber ? `Room ${profile.roomNumber}` : `${profile.activeCoursesCount ?? 0} active courses`}
          tone="text-red-400"
        />
      </div>
    );
  }

  if (role === 'FACULTY') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          icon={Award}
          label="Feedback Score"
          value={profile.feedbackScore != null ? `${profile.feedbackScore.toFixed(2)} / 5` : '—'}
          detail="Student course evaluation"
          tone="text-emerald-400"
        />
        <StatTile
          icon={BookOpen}
          label="Authored Modules"
          value={profile.authoredModules ?? 0}
          detail="LMS & Curriculum content"
          tone="text-sky-400"
        />
        <StatTile
          icon={Layers}
          label="Research Citations"
          value={profile.researchCitations ?? 0}
          detail={profile.industrySyncPct ? `Industry Sync ${profile.industrySyncPct}` : 'Academic Publications'}
          tone="text-amber-400"
        />
        <StatTile
          icon={Package}
          label="Package Modules"
          value={moduleCount}
          detail={profile.packageName || 'Faculty Package'}
          tone="text-red-400"
        />
      </div>
    );
  }

  if (role === 'WARDEN') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          icon={Building2}
          label="Assigned Hall"
          value={profile.hostelBlock || 'All Blocks'}
          detail={profile.roomNumber ? `Office ${profile.roomNumber}` : 'Residence Hall Jurisdiction'}
          tone="text-amber-400"
        />
        <StatTile
          icon={Users}
          label="Hostel Residents"
          value={profile.managedResidentsCount ?? 0}
          detail="Registered student residents"
          tone="text-sky-400"
        />
        <StatTile
          icon={QrCode}
          label="Pending Gate Passes"
          value={profile.pendingHostelPassesCount ?? 0}
          detail="Awaiting Warden decision"
          tone="text-red-400"
        />
        <StatTile
          icon={Package}
          label="Package Modules"
          value={moduleCount}
          detail={profile.packageName || 'Warden Package'}
          tone="text-emerald-400"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatTile
        icon={Users}
        label="Portal Users"
        value={profile.totalUsersCount ?? 0}
        detail="Admin, Student, Faculty, Warden"
        tone="text-red-400"
      />
      <StatTile
        icon={Package}
        label="Access Packages"
        value={profile.totalPackagesCount ?? 0}
        detail={`${moduleCount} modules enabled for you`}
        tone="text-emerald-400"
      />
      <StatTile
        icon={GraduationCap}
        label="Active Courses"
        value={profile.totalCoursesCount ?? 0}
        detail="Synced to Exam & LMS"
        tone="text-sky-400"
      />
      <StatTile
        icon={ClipboardCheck}
        label="Pending Out-Passes"
        value={profile.pendingHostelPassesCount ?? 0}
        detail={`${profile.managedResidentsCount ?? 0} student residents`}
        tone="text-amber-400"
      />
    </div>
  );
};

export default ProfileMetricsGrid;
