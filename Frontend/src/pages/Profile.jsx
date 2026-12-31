import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit2, Lock, RefreshCw } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProfileHeroBanner from '../components/profile/ProfileHeroBanner.jsx';
import ProfileMetricsGrid from '../components/profile/ProfileMetricsGrid.jsx';
import ProfileOverviewTabs from '../components/profile/ProfileOverviewTabs.jsx';
import ProfilePersonalSection from '../components/profile/ProfilePersonalSection.jsx';
import ProfileAddressSection from '../components/profile/ProfileAddressSection.jsx';
import ProfileContactSection from '../components/profile/ProfileContactSection.jsx';
import ProfileIdentitySection from '../components/profile/ProfileIdentitySection.jsx';
import ProfileDependentsSection from '../components/profile/ProfileDependentsSection.jsx';
import ProfileQualificationSection from '../components/profile/ProfileQualificationSection.jsx';
import ProfileDisciplineSection from '../components/profile/ProfileDisciplineSection.jsx';
import ProfileHallSection from '../components/profile/ProfileHallSection.jsx';
import ProfilePackageAccessSection from '../components/profile/ProfilePackageAccessSection.jsx';
import ProfileSecuritySection from '../components/profile/ProfileSecuritySection.jsx';
import ProfileDateScheduleSection from '../components/profile/ProfileDateScheduleSection.jsx';
import ProfileKlerpExtrasSection from '../components/profile/ProfileKlerpExtrasSection.jsx';
import ProfileExtendedEditModal from '../components/profile/ProfileExtendedEditModal.jsx';
import { useRbac } from '../context/RbacContext.jsx';
import { apiFetch } from '../utils/api.js';
import {profileTabsForRole} from '../utils/routeAccess.js';
import { resolveModuleDestination } from '../utils/moduleRoutes.js';

const VALID_TABS = new Set([
  'date',
  'personal',
  'address',
  'contact',
  'identity',
  'dependents',
  'qualification',
  'publications',
  'patents',
  'activities',
  'awards',
  'advisors',
  'courses',
  'discipline',
  'hall',
  'package',
  'security',
]);

const getTodayIso = () => new Date().toISOString().slice(0, 10);

const Profile = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { rbac, can, isAdmin, refreshRbac } = useRbac();
  const [profile, setProfile] = useState(null);
  const [klerpTabs, setKlerpTabs] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => searchParams.get('date') || getTodayIso());
  const [dateSummary, setDateSummary] = useState(null);
  const [runningDateFn, setRunningDateFn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const tabParam = (searchParams.get('tab') || '').toLowerCase();
  const profileTabs=profileTabsForRole(profile?.role||rbac?.role);
  const activeTab=profileTabs.includes(tabParam)?tabParam:'personal';

  const selectTab = (nextTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const loadProfile = useCallback(async ({ manual = false } = {}) => {
    if (manual) setRefreshing(true);
    try {
      const [data, tabsResp] = await Promise.all([
        apiFetch('/api/profile/me'),
        apiFetch('/api/profile/me/klerp-tabs').catch(() => null),
      ]);
      setProfile(data);
      setKlerpTabs(tabsResp);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your profile.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadDateFunctions = useCallback(async (targetDate) => {
    const effective = targetDate || getTodayIso();
    setRunningDateFn(true);
    try {
      const summary = await apiFetch(`/api/profile/me/date-summary?date=${encodeURIComponent(effective)}`);
      setDateSummary(summary);
    } catch (requestError) {
      setError(requestError.message || 'Unable to execute date functions.');
    } finally {
      setRunningDateFn(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
    const timer = window.setInterval(() => {
      loadProfile();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadProfile]);

  useEffect(() => {
    if(['STUDENT','FACULTY'].includes(rbac?.role))loadDateFunctions(selectedDate);
  }, [loadDateFunctions, selectedDate,rbac?.role]);

  const handleChangeDate = (nextDate) => {
    const val = nextDate || getTodayIso();
    setSelectedDate(val);
    const next = new URLSearchParams(searchParams);
    next.set('date', val);
    setSearchParams(next, { replace: true });
  };

  const role = profile?.role || rbac?.role;
  const canManageUsers = Boolean(isAdmin || can({ module: 'USER_CONFIG', action: 'EDIT' }));
  const hasHostelAccess = Boolean(can({ module: 'HOSTEL', action: 'VIEW' }));
  const canViewExams = Boolean(can({ module: 'EXAMINATION', action: 'VIEW' }));
  const hostelPath = hasHostelAccess
    ? resolveModuleDestination('HOSTEL', { role, permissions: rbac?.permissions }).path
    : null;
  const moduleCount = rbac?.allowedModules?.length || 0;
  const passCount = profile?.recentGatePasses?.length || 0;
  const disciplineCount = profile?.disciplineIssues?.length || 0;

  const editButton = isAdmin ? (
    <button
      type="button"
      onClick={() => setIsEditModalOpen(true)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300 hover:bg-red-600 hover:text-white transition-colors"
    >
      <Edit2 size={11} aria-hidden="true" /> Edit Details
    </button>
  ) : null;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="KLU ERP Account"
        title="Unified Hall &"
        accent="Profile."
        subtitle="Personal, address, contact, identity, dependents, qualification, discipline, hall, package & security records."
        actions={
          <button
            type="button"
            onClick={() => loadProfile({ manual: true })}
            disabled={refreshing}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>
        }
      />

      {profile?.suspended && (
        <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-600/15 p-4 flex items-start gap-3">
          <Lock size={18} className="mt-0.5 flex-shrink-0 text-red-400" aria-hidden="true" />
          <div className="text-xs space-y-1">
            <p className="font-black uppercase tracking-wider text-red-300">
              Account Suspended — ERP Locked to View-Only Details
            </p>
            <p className="text-slate-200">
              {profile.suspensionReason || 'Administrative suspension applied.'} Check the Discipline Issues tab for full details.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-300">
          {error}
        </div>
      )}

      {loading && !profile ? (
        <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading profile">
          <div className="h-44 rounded-3xl border border-white/10 bg-white/[0.04]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="h-28 rounded-2xl border border-white/10 bg-white/[0.04]" />
            <div className="h-28 rounded-2xl border border-white/10 bg-white/[0.04]" />
            <div className="h-28 rounded-2xl border border-white/10 bg-white/[0.04]" />
            <div className="h-28 rounded-2xl border border-white/10 bg-white/[0.04]" />
          </div>
          <div className="h-64 rounded-2xl border border-white/10 bg-white/[0.04]" />
        </div>
      ) : profile ? (
        <>
          <ProfileHeroBanner
            profile={profile}
            bioCard={klerpTabs?.bioCard}
            canManageUsers={canManageUsers}
            hostelPath={hostelPath}
            onSelectSecurityTab={() => selectTab('security')}
            selectedDate={selectedDate}
            todayDate={getTodayIso()}
            dateSummary={dateSummary}
            runningDateFn={runningDateFn}
            onChangeDate={handleChangeDate}
            onResetToday={() => handleChangeDate(getTodayIso())}
            onRunDateFunctions={() => loadDateFunctions(selectedDate)}
            onOpenDateTab={() => selectTab('date')}
          />

          <ProfileMetricsGrid profile={profile} moduleCount={moduleCount} />

          <ProfileOverviewTabs
            allowedTabs={profileTabs}
            activeTab={activeTab}
            onChangeTab={selectTab}
            disciplineCount={disciplineCount}
            isSuspended={Boolean(profile.suspended)}
            passCount={passCount}
            moduleCount={moduleCount}
            dateClassCount={dateSummary?.scheduledClasses?.length || 0}
            coursesCount={klerpTabs?.tabsData?.COURSES?.length || 0}
          />

          {activeTab === 'date' && (
            <ProfileDateScheduleSection
              dateSummary={dateSummary}
              loading={runningDateFn}
              selectedDate={selectedDate}
              onRunDateFunctions={() => loadDateFunctions(selectedDate)}
            />
          )}
          {activeTab === 'personal' && (
            <ProfilePersonalSection
              profile={profile}
              klerpPersonal={klerpTabs?.personalInformation}
              bioCard={klerpTabs?.bioCard}
              editAction={editButton}
            />
          )}
          {activeTab === 'address' && <ProfileAddressSection profile={profile} editAction={editButton} />}
          {activeTab === 'contact' && <ProfileContactSection profile={profile} editAction={editButton} />}
          {activeTab === 'identity' && <ProfileIdentitySection profile={profile} editAction={editButton} />}
          {activeTab === 'dependents' && <ProfileDependentsSection profile={profile} editAction={editButton} />}
          {activeTab === 'qualification' && <ProfileQualificationSection profile={profile} editAction={editButton} />}
          {(['publications', 'patents', 'activities', 'awards', 'advisors', 'courses'].includes(activeTab)) && (
            <ProfileKlerpExtrasSection activeTab={activeTab} klerpTabs={klerpTabs} />
          )}
          {activeTab === 'discipline' && (
            <ProfileDisciplineSection
              profile={profile}
              isAdmin={Boolean(isAdmin)}
              onRefreshProfile={async () => {
                await Promise.all([loadProfile({ manual: true }), refreshRbac()]);
              }}
            />
          )}
          {activeTab === 'hall' && (
            <ProfileHallSection
              profile={profile}
              hostelPath={hostelPath}
              canViewExams={canViewExams}
            />
          )}
          {activeTab === 'package' && (
            <ProfilePackageAccessSection
              profile={profile}
              rbac={rbac}
              isAdmin={Boolean(isAdmin)}
            />
          )}
          {activeTab === 'security' && <ProfileSecuritySection profile={profile} />}

          {isAdmin && (
            <ProfileExtendedEditModal
              open={isEditModalOpen}
              userId={profile.id}
              userLabel={`${profile.name || profile.username} (${profile.username})`}
              initialDetails={profile.details}
              initialKlerpBio={{
                ...(klerpTabs?.bioCard || {}),
                ...(klerpTabs?.personalInformation || {}),
                ...(klerpTabs?.tabsData?.ADVISORS || {}),
              }}
              onClose={() => setIsEditModalOpen(false)}
              onSaved={() => loadProfile({ manual: true })}
            />
          )}
        </>
      ) : null}
    </div>
  );
};

export default Profile;
