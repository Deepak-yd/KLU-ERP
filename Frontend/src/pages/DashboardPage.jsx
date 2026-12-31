import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw, User } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import DashboardKpiGrid from '../components/dashboard/DashboardKpiGrid.jsx';
import DashboardChartsSection from '../components/dashboard/DashboardChartsSection.jsx';
import DashboardInsightsPanel from '../components/dashboard/DashboardInsightsPanel.jsx';
import DashboardQuickActions from '../components/dashboard/DashboardQuickActions.jsx';
import DashboardRecentActivity from '../components/dashboard/DashboardRecentActivity.jsx';
import { useRbac } from '../context/RbacContext.jsx';
import { apiFetch } from '../utils/api.js';

const DashboardPage = () => {
  const { rbac, can } = useRbac();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async ({ manual = false } = {}) => {
    if (manual) setRefreshing(true);
    try {
      const payload = await apiFetch('/api/dashboard');
      setData(payload);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Dashboard could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = window.setInterval(() => loadDashboard(), 15000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  const role = data?.role || rbac?.role || 'PORTAL';
  const packageName = rbac?.packageName || `${role} Package`;
  const ROLE_SUBTITLES = {
    STUDENT: 'Your personal GPA, attendance compliance, enrolled courses, and hall updates.',
    FACULTY: 'Your department cohort attendance, subject marks, authored modules, and LMS uploads.',
    WARDEN: 'Your residence hall occupancy, pending student gate passes, and maintenance status.',
    ADMISSION: 'Applications, registration fees and student onboarding.',
    ADMIN: 'Campus-wide accounts, courses, attendance compliance, and operational activity.',
  };
  const subtitle = ROLE_SUBTITLES[role] || 'Live ERP metrics scoped to your assigned package.';

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow={`${role} • ${packageName}`}
        title={{ADMIN:"University",ADMISSION:"Admission",FACULTY:"Faculty",STUDENT:"Student",WARDEN:"Hostel"}[role]||"Campus"}
        accent="Dashboard."
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/portal/profile"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200 transition-colors"
            >
              <User size={14} className="text-red-400" aria-hidden="true" />
              <span>My Profile</span>
            </Link>
            <button
              type="button"
              onClick={() => loadDashboard({ manual: true })}
              disabled={refreshing}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        }
      />

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertTriangle size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <DashboardKpiGrid data={data} loading={loading && !data} can={can} />

      <DashboardChartsSection data={data} loading={loading && !data} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-6">
          <DashboardQuickActions rbac={rbac} />
        </div>
        <div className="xl:col-span-5 space-y-6">
          <DashboardInsightsPanel insights={data?.insights || []} loading={loading && !data} />
          <DashboardRecentActivity items={data?.recentActivity || []} loading={loading && !data} />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
