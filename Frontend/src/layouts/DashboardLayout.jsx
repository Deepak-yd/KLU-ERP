import React, { useState, useEffect } from 'react';
import { useNavigate, Outlet } from 'react-router-dom';
import {
  GraduationCap, CalendarCheck, FileText, Users, BookOpen,
  LayoutDashboard, QrCode, Wallet, Building2,
  Home, Clock, User, Package, Bus, CheckSquare, Wrench, Server
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useRbac } from '../context/RbacContext.jsx';
import SidebarNav from '../components/layout/SidebarNav.jsx';
import TopHeader from '../components/layout/TopHeader.jsx';

const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isHoverRevealed, setIsHoverRevealed] = useState(false);
  const [user, setUser] = useState(null);

  const { rbac: rbacProfile, refreshRbac, clearRbac, can, lockedPeriods } = useRbac();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      navigate('/login');
    } else {
      setUser(JSON.parse(userData));
      refreshRbac();
    }
  }, [navigate, refreshRbac]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    clearRbac();
    navigate('/login');
  };

  if (!user) return null;

  const role = rbacProfile?.role || user.role;
  const hasPerm = (module, action = 'VIEW') => Boolean(rbacProfile && can({ module, action }));
  const modActions = (module) => rbacProfile?.permissions?.[module]?.actions || [];
  const modScope = (module) => rbacProfile?.permissions?.[module]?.scope || 'SELF';
  const canMutate = (module) =>
    ['CREATE', 'EDIT', 'UPLOAD', 'DELETE', 'APPROVE'].some((a) => modActions(module).includes(a));

  const buildDynamicMenu = () => {
    const groups = [];

    // 1. Core
    const coreItems = [
      { path: '/portal/overview', icon: Home, label: 'Home' },
    ];
    if (hasPerm('ANALYTICS', 'VIEW')) {
      coreItems.push({ path: '/portal/dashboard', icon: LayoutDashboard, label: 'Dashboard' });
    }
    coreItems.push({ path: '/portal/profile', icon: User, label: 'Profile' });
    groups.push({ group: 'Core', items: coreItems });

    // 2. Administration (USER_CONFIG)
    if (hasPerm('USER_CONFIG', 'VIEW') || role === 'ADMIN') {
      groups.push({
        group: 'Administration',
        items: [
          { path: '/portal/admin/users', icon: Users, label: 'User Management' },
          { path: '/portal/admin/rbac', icon: Package, label: 'Packages & Permissions' },
          { path: '/portal/admin/services', icon: Server, label: 'Eureka Services' },
        ],
      });
    }

    // 3. Academics — separate dedicated page & route for View-Only vs Edit/Upload
    const academicItems = [];
    if (hasPerm('STUDENT_RECORDS', 'VIEW')) {
      const isSelfStudent = role === 'STUDENT' && modScope('STUDENT_RECORDS') === 'SELF';
      academicItems.push({
        path: isSelfStudent ? '/portal/student/academic' : '/portal/student-records',
        icon: LayoutDashboard,
        label: isSelfStudent ? 'My Academic Record' : (role === 'FACULTY' ? 'Student Information' : 'Student Records'),
      });
    }
    if (hasPerm('CURRICULUM', 'VIEW')) {
      const canEditCurr = canMutate('CURRICULUM');
      academicItems.push({
        path: canEditCurr ? '/portal/admin/courses' : '/portal/lms/courses',
        icon: GraduationCap,
        label: canEditCurr ? 'Manage Courses' : 'Courses & Subjects',
      });
    }
    if (hasPerm('TIMETABLE', 'VIEW')) {
      academicItems.push({
        path: '/portal/klerp/timetable',
        icon: Clock,
        label: canMutate('TIMETABLE') ? 'Manage Time Tables' : 'Time Tables',
      });
    }
    if (hasPerm('ATTENDANCE', 'VIEW')) {
      const canEditAtt = canMutate('ATTENDANCE');
      academicItems.push({
        path: canEditAtt
          ? '/portal/faculty/attendance'
          : (role === 'STUDENT' ? '/portal/student/attendance' : '/portal/faculty/attendance-roster'),
        icon: CalendarCheck,
        label: canEditAtt ? 'Manage Attendance' : (role === 'STUDENT' ? 'My Attendance' : 'Attendance Roster'),
      });
    }
    if (hasPerm('EXAMINATION', 'VIEW')) {
      const canEditExam = canMutate('EXAMINATION');
      if (canEditExam) {
        academicItems.push({ path: '/portal/faculty/marks', icon: FileText, label: 'Marks & CSV Upload' });
      } else if (role === 'STUDENT') {
        academicItems.push({ path: '/portal/student/results', icon: FileText, label: 'Marks & Results' });
        academicItems.push({ path: '/portal/exams', icon: QrCode, label: 'Hall Ticket' });
      } else {
        academicItems.push({ path: '/portal/faculty/marks-view', icon: FileText, label: 'Marks Ledger' });
      }
    }
    if (hasPerm('LMS', 'VIEW')) {
      const canEditLms = canMutate('LMS');
      if (canEditLms) {
        academicItems.push({ path: '/portal/lms/instructor/courses', icon: BookOpen, label: 'LMS Uploads & Assignments' });
      } else if (role === 'STUDENT') {
        academicItems.push({ path: '/portal/lms/student/courses', icon: BookOpen, label: 'Courses & Materials' });
        academicItems.push({ path: '/portal/lms/student/assignments', icon: FileText, label: 'Assignments' });
      } else {
        academicItems.push({ path: '/portal/lms/materials', icon: BookOpen, label: 'LMS Materials' });
      }
    }
    if (academicItems.length > 0) {
      const anyAcademicEdit = ['STUDENT_RECORDS', 'CURRICULUM', 'TIMETABLE', 'ATTENDANCE', 'EXAMINATION', 'LMS']
        .some((m) => hasPerm(m, 'VIEW') && canMutate(m));
      groups.push({
        group: anyAcademicEdit ? 'Academics (Edit & Upload)' : 'Academics (View Only)',
        items: academicItems,
      });
    }

    // 4. Hostel & Campus Modules
    const campusItems = [];
    if (hasPerm('HOSTEL', 'VIEW')) {
      const isHostelManager = hasPerm('HOSTEL', 'APPROVE') || hasPerm('HOSTEL', 'DELETE') || role === 'WARDEN' || role === 'ADMIN';
      campusItems.push({
        path: isHostelManager ? '/portal/services/hostel' : '/portal/student/hostel',
        icon: Building2,
        label: isHostelManager ? 'Hostel & Gate Passes' : 'My Hostel',
      });
    }
    if (hasPerm('INFRASTRUCTURE', 'VIEW')) {
      campusItems.push({ path: '/portal/klerp/ticketing', icon: Wrench, label: 'Maintenance Tickets' });
    }
    if (hasPerm('FEES', 'VIEW')) {
      campusItems.push({ path: '/portal/finance/fees', icon: Wallet, label: 'Fees & Payments' });
    }
    if (hasPerm('LIBRARY', 'VIEW')) {
      campusItems.push({ path: '/portal/services/library', icon: BookOpen, label: 'Library' });
    }
    if (hasPerm('TRANSPORT', 'VIEW')) {
      campusItems.push({ path: '/portal/klerp/transport', icon: Bus, label: 'Transport' });
    }
    if (hasPerm('STUDENT_SERVICES', 'VIEW')) {
      campusItems.push({ path: '/portal/klerp/nodue', icon: CheckSquare, label: 'Student Services & No-Due' });
    }
    if (campusItems.length > 0) {
      groups.push({ group: 'Hostel & Campus', items: campusItems });
    }

    return groups;
  };

  const activeMenu = buildDynamicMenu();
  const packageLabel = rbacProfile?.packageName || user.packageName || `${role} Package`;
  const moduleCount = rbacProfile?.allowedModules?.length || 0;
  const scopeBadge = `${role} • ${packageLabel}${rbacProfile?.hasCustomOverrides ? ' (Custom)' : ''} • ${moduleCount} Modules`;

  return (
    <div data-theme={isDarkMode ? 'dark' : 'light'} className="erp-ambient-canvas spatial-scene portal-root relative min-h-screen text-slate-200 selection:bg-red-600/30 font-sans overflow-hidden">
      <div className="bg-mesh" />
      <div className="fixed inset-0 neo-grid pointer-events-none opacity-40" />
      <div className="fixed -top-24 -left-24 w-96 h-96 bg-red-600/10 rounded-full blur-[120px] animate-pulse-glow" />
      <div className="fixed top-1/2 -right-48 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[150px] animate-pulse-glow" style={{ animationDelay: '-4s' }} />
      <div className="fixed -bottom-48 left-1/4 w-80 h-80 bg-red-900/10 rounded-full blur-[100px] animate-pulse-glow" style={{ animationDelay: '-2s' }} />

      <div className="relative z-10 p-4 gap-4 flex min-h-screen">
        {isSidebarOpen && (
          <div
            onClick={() => {
              setIsSidebarOpen(false);
              setIsHoverRevealed(false);
            }}
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 md:hidden"
          />
        )}

        <SidebarNav
          activeMenu={activeMenu}
          role={role}
          packageLabel={packageLabel}
          isSidebarOpen={isSidebarOpen}
          isHoverRevealed={isHoverRevealed}
          setIsHoverRevealed={setIsHoverRevealed}
          onLogout={handleLogout}
        />

        <main className="flex-1 min-w-0 flex flex-col h-[calc(100vh-2rem)] glass bg-white/5 backdrop-blur-sm border border-white/10 rounded-[2.5rem] overflow-hidden shadow-inner">
          <TopHeader
            user={user}
            activeMenu={activeMenu}
            scopeBadge={scopeBadge}
            suspended={Boolean(rbacProfile?.suspended)}
            lockedPeriods={lockedPeriods}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          />
          <div className="flex-1 overflow-y-auto px-4 md:px-10 py-6 md:py-8">
            {rbacProfile?.suspended && (
              <div role="alert" className="mb-6 rounded-2xl border border-red-500/40 bg-red-600/15 px-5 py-3.5 text-xs text-red-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong className="uppercase tracking-wider text-red-300">ERP View-Only Suspension Active:</strong>{' '}
                  <span>{rbacProfile.suspensionReason || 'Your account is suspended. You can inspect details, while edits and submissions are locked.'}</span>
                </div>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
