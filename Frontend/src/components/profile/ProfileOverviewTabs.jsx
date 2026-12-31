import React from 'react';
import {
  AlertTriangle, Award, BadgeCheck, BookOpen, Building2, Calendar, Compass,
  FileText, GraduationCap, KeyRound, Lightbulb, MapPin, Package, Phone,
  Sparkles, User, Users
} from 'lucide-react';

const ProfileOverviewTabs = ({
  activeTab,
  allowedTabs,
  onChangeTab,
  disciplineCount = 0,
  isSuspended = false,
  passCount = 0,
  moduleCount = 0,
  dateClassCount = 0,
  coursesCount = 0,
}) => {
  const tabs = [
    {
      id: 'date',
      label: 'Live Date & Day Ops',
      icon: Calendar,
      badge: dateClassCount > 0 ? dateClassCount : null,
    },
    { id: 'personal', label: 'Personal Information', icon: User },
    { id: 'address', label: 'Address Details', icon: MapPin },
    { id: 'contact', label: 'Contact Information', icon: Phone },
    { id: 'identity', label: 'Identity Information', icon: BadgeCheck },
    { id: 'dependents', label: 'Dependents Details', icon: Users },
    { id: 'qualification', label: 'Qualification Details', icon: GraduationCap },
    { id: 'publications', label: 'Publications', icon: FileText },
    { id: 'patents', label: 'Patents', icon: Lightbulb },
    { id: 'activities', label: 'Activities', icon: Sparkles },
    { id: 'awards', label: 'Awards', icon: Award },
    { id: 'advisors', label: 'Advisors', icon: Compass },
    {
      id: 'courses',
      label: 'Courses',
      icon: BookOpen,
      badge: coursesCount > 0 ? coursesCount : null,
    },
    {
      id: 'discipline',
      label: 'Discipline Issues',
      icon: AlertTriangle,
      badge: isSuspended ? 'LOCKED' : (disciplineCount > 0 ? disciplineCount : null),
      alert: isSuspended,
    },
    {
      id: 'hall',
      label: 'Hall & Campus',
      icon: Building2,
      badge: passCount > 0 ? passCount : null,
    },
    {
      id: 'package',
      label: 'Package & Access',
      icon: Package,
      badge: moduleCount > 0 ? moduleCount : null,
    },
    { id: 'security', label: 'Security', icon: KeyRound },
  ];

  return (
    <div
      role="tablist"
      aria-label="Profile sections"
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5"
    >
      {tabs.filter(tab=>!allowedTabs||allowedTabs.includes(tab.id)).map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`profile-tab-${tab.id}`}
            aria-selected={isActive}
            aria-controls={`profile-panel-${tab.id}`}
            onClick={() => onChangeTab(tab.id)}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold tracking-wide transition-all ${
              isActive
                ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                : tab.alert
                  ? 'border border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-600/20'
                  : 'border border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <tab.icon size={14} aria-hidden="true" />
            <span>{tab.label}</span>
            {tab.badge != null && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : tab.alert
                      ? 'bg-red-500/25 text-red-200'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ProfileOverviewTabs;
