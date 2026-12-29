import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Award, BookOpen, Building2, CheckCircle2,
  ClipboardCheck, GraduationCap, Target, Users, Wallet, Wrench
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const formatNum = (value, suffix = '') => (
  value == null ? '—' : `${Number(value).toFixed(1)}${suffix}`
);

const KpiTile = ({ icon: Icon, label, value, detail, tone = 'text-red-400', to, loading }) => {
  const inner = (
    <Card className="h-full border-white/10 bg-white/[0.04] p-5 flex flex-col justify-between gap-4 hover:border-red-500/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</span>
        <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 ${tone}`}>
          <Icon size={18} aria-hidden="true" />
        </div>
      </div>
      <div>
        {loading ? (
          <div className="h-8 w-24 animate-pulse rounded-lg bg-white/10" />
        ) : (
          <p className="text-3xl font-black tracking-tight text-white tabular-nums">{value}</p>
        )}
        <p className="mt-1.5 text-xs text-slate-400 truncate">{detail}</p>
      </div>
    </Card>
  );

  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner;
};

const DashboardKpiGrid = ({ data, loading, can }) => {
  const role = data?.role;
  const summary = data?.summary;
  const campus = data?.campus;
  const faculty = data?.faculty;

  const canSee = (module) => (can ? can({ module, action: 'VIEW' }) : false);

  if (role === 'STUDENT') {
    const feeDue = campus?.totalFeeDue ?? 0;
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          icon={GraduationCap}
          label="My CGPA / Avg Mark"
          value={campus?.averageCgpa != null ? campus.averageCgpa.toFixed(2) : formatNum(summary?.averageMark)}
          detail={`${summary?.assessmentCount ?? 0} personal assessments`}
          tone="text-sky-400"
          to={canSee('EXAMINATION') ? '/portal/student/results' : null}
          loading={loading}
        />
        <KpiTile
          icon={Activity}
          label="My Attendance"
          value={formatNum(summary?.attendanceRate, '%')}
          detail={summary?.attendanceRate != null && summary.attendanceRate >= 75 ? 'Eligible for exam hall ticket' : 'Below 75% requirement'}
          tone="text-emerald-400"
          to={canSee('ATTENDANCE') ? '/portal/student/attendance' : null}
          loading={loading}
        />
        <KpiTile
          icon={BookOpen}
          label="My Courses & Materials"
          value={campus?.totalCourses ?? 0}
          detail={`${campus?.totalMaterials ?? 0} course files · ${campus?.totalAssignments ?? 0} assignments`}
          tone="text-red-400"
          to={canSee('LMS') ? '/portal/lms/student/courses' : null}
          loading={loading}
        />
        <KpiTile
          icon={Wallet}
          label="My Fee Balance"
          value={`INR ${Number(feeDue).toLocaleString('en-IN')}`}
          detail={feeDue > 0 ? 'Pending clearance' : 'All dues cleared'}
          tone={feeDue > 0 ? 'text-amber-400' : 'text-emerald-400'}
          to={canSee('FEES') ? '/portal/finance/fees' : null}
          loading={loading}
        />
      </section>
    );
  }

  if (role === 'WARDEN') {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          icon={Users}
          label="Hall Residents"
          value={campus?.totalStudents ?? 0}
          detail="Students under hall oversight"
          tone="text-sky-400"
          to={canSee('STUDENT_RECORDS') ? '/portal/student-records' : null}
          loading={loading}
        />
        <KpiTile
          icon={Building2}
          label="Pending Gate Passes"
          value={campus?.pendingGatePasses ?? 0}
          detail="Awaiting Warden approval"
          tone="text-red-400"
          to={canSee('HOSTEL') ? '/portal/services/hostel' : null}
          loading={loading}
        />
        <KpiTile
          icon={CheckCircle2}
          label="Approved Out-Passes"
          value={campus?.approvedGatePasses ?? 0}
          detail="Issued with QR verification"
          tone="text-emerald-400"
          to={canSee('HOSTEL') ? '/portal/services/hostel' : null}
          loading={loading}
        />
        <KpiTile
          icon={Wrench}
          label="Open Maintenance"
          value={campus?.openMaintenanceTickets ?? 0}
          detail={`${campus?.resolvedMaintenanceTickets ?? 0} resolved tickets`}
          tone="text-amber-400"
          to={canSee('INFRASTRUCTURE') ? '/portal/klerp/ticketing' : null}
          loading={loading}
        />
      </section>
    );
  }

  if (role === 'FACULTY') {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          icon={Award}
          label={faculty?.feedbackScore != null ? 'Feedback / Dept Avg' : 'Dept Avg Mark'}
          value={faculty?.feedbackScore != null ? `${faculty.feedbackScore.toFixed(2)} / 5` : formatNum(summary?.averageMark)}
          detail={faculty?.department || 'Department academic standing'}
          tone="text-emerald-400"
          to={canSee('EXAMINATION') ? '/portal/faculty/marks' : null}
          loading={loading}
        />
        <KpiTile
          icon={Activity}
          label="Dept Cohort Attendance"
          value={formatNum(summary?.attendanceRate, '%')}
          detail={`${summary?.learnerCount ?? 0} student(s) in department`}
          tone="text-sky-400"
          to={canSee('ATTENDANCE') ? '/portal/faculty/attendance' : null}
          loading={loading}
        />
        <KpiTile
          icon={BookOpen}
          label="My Courses & Uploads"
          value={campus?.totalCourses ?? 0}
          detail={`${faculty?.uploadedMaterials ?? campus?.totalMaterials ?? 0} uploaded · ${faculty?.authoredModules ?? 0} authored`}
          tone="text-red-400"
          to={canSee('LMS') ? '/portal/lms/instructor/courses' : null}
          loading={loading}
        />
        <KpiTile
          icon={Target}
          label="Low Attendance Alerts"
          value={summary?.attentionSubjects ?? 0}
          detail="Subjects below 75% in cohort"
          tone="text-amber-400"
          to={canSee('STUDENT_RECORDS') ? '/portal/student-records' : null}
          loading={loading}
        />
      </section>
    );
  }

  if (role === 'ADMISSION') {
    const ops = data?.operationsBreakdown || [];
    const paidCount = ops.find((x) => x.name === 'Fee Paid (15k)')?.count ?? 0;
    const onboardedCount = ops.find((x) => x.name === 'Onboarded Students')?.count ?? 0;
    const awaitingCount = ops.find((x) => x.name === 'Awaiting Student Update')?.count ?? 0;
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          icon={GraduationCap}
          label="Enrolled Students"
          value={campus?.totalStudents ?? 0}
          detail="Active student records in ERP"
          tone="text-sky-400"
          to={canSee('ADMISSION') ? '/portal/admissions' : null}
          loading={loading}
        />
        <KpiTile
          icon={Wallet}
          label="₹15k Registrations Paid"
          value={paidCount}
          detail={`INR ${(paidCount * 15000).toLocaleString('en-IN')} collected`}
          tone="text-emerald-400"
          to={canSee('ADMISSION') ? '/portal/admissions' : null}
          loading={loading}
        />
        <KpiTile
          icon={CheckCircle2}
          label="Onboarded via Link"
          value={onboardedCount}
          detail="Profile details & password updated"
          tone="text-red-400"
          to={canSee('ADMISSION') ? '/portal/admissions' : null}
          loading={loading}
        />
        <KpiTile
          icon={ClipboardCheck}
          label="Awaiting Self-Update"
          value={awaitingCount}
          detail="Pending /student-onboarding submission"
          tone="text-amber-400"
          to={canSee('ADMISSION') ? '/portal/admissions' : null}
          loading={loading}
        />
      </section>
    );
  }

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <KpiTile
        icon={Users}
        label="Portal Accounts"
        value={campus?.totalUsers ?? 0}
        detail={`${campus?.totalStudents ?? 0} students · ${campus?.totalFaculty ?? 0} faculty · ${campus?.totalWardens ?? 0} wardens`}
        tone="text-red-400"
        to="/portal/admin/users"
        loading={loading}
      />
      <KpiTile
        icon={BookOpen}
        label="Courses & LMS"
        value={campus?.totalCourses ?? 0}
        detail={`${campus?.totalSubjects ?? 0} subjects · ${campus?.totalMaterials ?? 0} materials`}
        tone="text-sky-400"
        to="/portal/admin/courses"
        loading={loading}
      />
      <KpiTile
        icon={Activity}
        label="Cohort Attendance"
        value={formatNum(summary?.attendanceRate, '%')}
        detail={`${summary?.assessmentCount ?? 0} marks recorded`}
        tone="text-emerald-400"
        to="/portal/faculty/attendance"
        loading={loading}
      />
      <KpiTile
        icon={ClipboardCheck}
        label="Pending Operations"
        value={(campus?.pendingGatePasses ?? 0) + (campus?.openMaintenanceTickets ?? 0)}
        detail={`${campus?.pendingGatePasses ?? 0} passes · ${campus?.openMaintenanceTickets ?? 0} open tickets`}
        tone="text-amber-400"
        to="/portal/services/hostel"
        loading={loading}
      />
    </section>
  );
};

export default DashboardKpiGrid;
