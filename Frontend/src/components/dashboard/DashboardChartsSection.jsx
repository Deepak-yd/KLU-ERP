import React, { useEffect, useState } from 'react';
import { BarChart3, LineChart as LineChartIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Card from '../ui/Card.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';

const ChartEmpty = ({ message }) => (
  <div className="flex h-full min-h-[220px] items-center justify-center rounded-xl border border-dashed border-white/10 px-6 text-center">
    <p className="max-w-xs text-xs leading-5 text-slate-400">{message}</p>
  </div>
);

const DashboardChartsSection = ({ data, loading }) => {
  const { isDarkMode } = useTheme();
  const subjects = data?.subjects || [];
  const courses = data?.courses || [];
  const trend = data?.attendanceTrend || [];
  const roleBreakdown = data?.roleBreakdown || [];
  const operationsBreakdown = data?.operationsBreakdown || [];
  const role = data?.role;

  const [leftMode, setLeftMode] = useState('auto');
  const [rightMode, setRightMode] = useState('auto');

  useEffect(() => {
    setLeftMode('auto');
    setRightMode('auto');
  }, [role]);

  const leftTabs = role === 'WARDEN'
    ? [{ id: 'blocks', label: 'Hall Blocks' }]
    : role === 'ADMISSION'
      ? [{ id: 'departments', label: 'By Department' }]
      : [
          { id: 'subjects', label: role === 'STUDENT' ? 'My Subjects' : 'Subjects' },
          { id: 'courses', label: role === 'STUDENT' ? 'My Courses' : 'Courses' },
        ];

  const rightTabs = role === 'WARDEN'
    ? [{ id: 'operations', label: 'Hostel & Maintenance' }]
    : role === 'ADMISSION'
      ? [{ id: 'operations', label: 'Payments & Onboarding' }]
      : role === 'FACULTY'
        ? [{ id: 'trend', label: 'Attendance Trend' }]
        : role === 'STUDENT'
          ? (operationsBreakdown.length > 0
              ? [{ id: 'trend', label: 'Attendance Trend' }, { id: 'operations', label: 'My Requests' }]
              : [{ id: 'trend', label: 'Attendance Trend' }])
          : [
              { id: 'trend', label: 'Trend' },
              { id: 'operations', label: 'Ops' },
              { id: 'roles', label: 'Users' },
            ];

  const resolvedLeft = leftMode === 'auto'
    ? (role === 'WARDEN' ? 'blocks' : role === 'ADMISSION' ? 'departments' : (subjects.length > 0 ? 'subjects' : 'courses'))
    : leftMode;

  const resolvedRight = rightMode === 'auto'
    ? (role === 'WARDEN' || role === 'ADMISSION'
        ? 'operations'
        : role === 'ADMIN'
          ? 'roles'
          : 'trend')
    : rightMode;

  const tickColor = isDarkMode ? '#94a3b8' : '#475569';
  const tooltipStyle = isDarkMode
    ? { background: '#111318', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#f8fafc' }
    : { background: '#ffffff', border: '1px solid rgba(15,23,42,0.14)', borderRadius: 12, color: '#0f172a', boxShadow: '0 10px 25px rgba(15,23,42,0.1)' };

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <Card className="xl:col-span-7 border-white/10 bg-white/[0.03] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <BarChart3 size={17} className="text-red-500" aria-hidden="true" />
              {resolvedLeft === 'blocks'
                ? 'Residents by Hostel Block'
                : resolvedLeft === 'departments'
                  ? 'Admissions by Department'
                  : resolvedLeft === 'subjects'
                    ? (role === 'STUDENT' ? 'My Subject Performance' : 'Department Subject Performance')
                    : (role === 'STUDENT' ? 'My Enrolled Courses' : 'Courses & LMS Activity')}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {resolvedLeft === 'blocks'
                ? 'Live student distribution across campus residence halls'
                : resolvedLeft === 'departments'
                  ? 'Registered student counts across engineering & professional departments'
                  : resolvedLeft === 'subjects'
                    ? 'Recorded marks average and attendance rate per subject'
                    : 'Materials, enrollments, and assignments scoped to your portal role'}
            </p>
          </div>

          {leftTabs.length > 1 && (
            <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1 text-[10px] font-black uppercase tracking-wider">
              {leftTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftMode(t.id)}
                  className={`rounded-lg px-2.5 py-1.5 transition-colors ${resolvedLeft === t.id ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-[310px] p-4 sm:p-6">
          {loading ? (
            <div className="h-full animate-pulse rounded-2xl bg-white/5" />
          ) : resolvedLeft === 'blocks' || resolvedLeft === 'departments' ? (
            roleBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roleBreakdown} margin={{ top: 8, right: 12, left: -18, bottom: 24 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Students" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty message={resolvedLeft === 'departments' ? 'No admissions registered yet.' : 'No student hostel residency data recorded yet.'} />
            )
          ) : resolvedLeft === 'subjects' ? (
            subjects.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjects} margin={{ top: 8, right: 12, left: -18, bottom: 42 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                  <XAxis dataKey="subject" tick={{ fill: tickColor, fontSize: 10 }} angle={-22} textAnchor="end" interval={0} height={60} />
                  <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v, name) => [`${Number(v).toFixed(1)}`, name]} />
                  <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="averageMark" name="Avg Mark" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="attendanceRate" name="Attendance %" fill="#34d399" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty message="No subject marks or attendance sessions recorded yet for your scope." />
            )
          ) : courses.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courses} margin={{ top: 8, right: 12, left: -18, bottom: 42 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="courseName" tick={{ fill: tickColor, fontSize: 10 }} angle={-20} textAnchor="end" interval={0} height={60} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="enrollments" name="Enrollments" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="materials" name="Materials" fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar dataKey="assignments" name="Assignments" fill="#34d399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty message="No courses assigned or enrolled for your account yet." />
          )}
        </div>
      </Card>

      <Card className="xl:col-span-5 border-white/10 bg-white/[0.03] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
              <LineChartIcon size={17} className="text-red-500" aria-hidden="true" />
              {resolvedRight === 'trend'
                ? 'Attendance Trend'
                : resolvedRight === 'roles'
                  ? 'Campus Role Mix'
                  : role === 'ADMISSION'
                    ? 'Fees & Self-Onboarding'
                    : (role === 'STUDENT' ? 'My Hostel & Support Requests' : 'Hostel & Maintenance Ops')}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {resolvedRight === 'trend'
                ? 'Monthly attendance progression'
                : resolvedRight === 'roles'
                  ? 'Account distribution across Admin, Student, Faculty, Warden, and Admission'
                  : role === 'ADMISSION'
                    ? '₹15,000 Razorpay capture vs student profile completion'
                    : 'Gate passes and maintenance ticket status'}
            </p>
          </div>

          {rightTabs.length > 1 && (
            <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1 text-[10px] font-black uppercase tracking-wider">
              {rightTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRightMode(t.id)}
                  className={`rounded-lg px-2 py-1.5 transition-colors ${resolvedRight === t.id ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-[310px] p-4 sm:p-6">
          {loading ? (
            <div className="h-full animate-pulse rounded-2xl bg-white/5" />
          ) : resolvedRight === 'trend' ? (
            trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 10, right: 12, left: -18, bottom: 8 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: tickColor, fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 10 }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toFixed(1)}%`, 'Attendance']} />
                  <Area type="monotone" dataKey="attendanceRate" stroke="#34d399" fill="#34d399" fillOpacity={0.18} strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty message="Monthly attendance session trend will appear once attendance sessions are marked." />
            )
          ) : resolvedRight === 'roles' ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleBreakdown} margin={{ top: 10, right: 12, left: -18, bottom: 8 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Accounts" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={operationsBreakdown} margin={{ top: 10, right: 12, left: -18, bottom: 20 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 10 }} angle={-15} textAnchor="end" interval={0} height={46} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 10 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Items" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </section>
  );
};

export default DashboardChartsSection;
