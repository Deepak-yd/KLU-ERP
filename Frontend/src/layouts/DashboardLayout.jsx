import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  GraduationCap, CalendarCheck, FileText, Users, BookOpen, ClipboardList,
  LayoutDashboard, QrCode, Wallet, Building2, UserPlus, Award, Briefcase,
  Compass, CreditCard, FolderKanban, GitPullRequest, HelpCircle, Home,
  Clock, Landmark, MessageSquare, Package, Bus, CheckSquare, Server, Wrench, User
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useRbac } from '../context/RbacContext.jsx';
import SidebarNav from '../components/layout/SidebarNav.jsx';
import TopHeader from '../components/layout/TopHeader.jsx';
import { routeAllowed, filterRoleMenu } from '../utils/routeAccess.js';

const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(()=>typeof window!=='undefined'&&window.innerWidth>=1024);
  const [isHoverRevealed, setIsHoverRevealed] = useState(false);
  const [user, setUser] = useState(null);

  const { rbac: rbacProfile, refreshRbac, clearRbac, can, lockedPeriods, error:accessError } = useRbac();
  const navigate = useNavigate();
  const location=useLocation();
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

  useEffect(() => { if (window.innerWidth < 1024) { setIsSidebarOpen(false); setIsHoverRevealed(false); } }, [location.pathname, location.search]); useEffect(() => { const media = window.matchMedia('(min-width: 1024px)'); const resize = () => { setIsSidebarOpen(media.matches); setIsHoverRevealed(false); }; const escape = (event) => { if (event.key === 'Escape') { setIsSidebarOpen(false); setIsHoverRevealed(false); } }; media.addEventListener('change', resize); window.addEventListener('keydown', escape); return () => { media.removeEventListener('change', resize); window.removeEventListener('keydown', escape); }; }, []); useEffect(() => { if (!user) return; const workspace = document.querySelector('.portal-root main'); if (!workspace) return; let frame = 0; const annotate = () => { frame = 0; for (const table of workspace.querySelectorAll('table')) { const head = table.tHead; if (!head || head.rows.length !== 1) continue; const headers = Array.from(head.rows[0].cells); if (!headers.length || headers.some(cell => cell.colSpan !== 1)) continue; const labels = headers.map(cell => (cell.getAttribute('aria-label') || cell.textContent || '').replace(/\s+/g, ' ').trim()); const dense = (labels[0] === 'Module' && labels[1] === 'Scope') || /^Day\s*\/\s*Slot$/i.test(labels[0] || ''); table.dataset.erpResponsive = dense ? 'matrix' : 'stacked'; if (dense) continue; for (const body of table.tBodies) { for (const row of body.rows) { let index = 0; for (const cell of row.cells) { if (cell.colSpan === 1) cell.dataset.mobileLabel = labels[index] || 'Action'; else cell.removeAttribute('data-mobile-label'); index += cell.colSpan; } } } } }; const schedule = () => { if (!frame) frame = requestAnimationFrame(annotate); }; annotate(); const observer = new MutationObserver(schedule); observer.observe(workspace, { childList: true, subtree: true, characterData: true }); return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); }; }, [user]); const handleLogout = () => {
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

    // 1. Core (Reference KL ERP + Connected University Workflows)
    const coreItems = [
      { path: '/portal/overview', icon: Home, label: 'Home' },
    ];
    if (hasPerm('ANALYTICS', 'VIEW')) {
      coreItems.push({ path: role==='ADMISSION'&&hasPerm('ADMISSION','VIEW')?'/portal/admissions?tab=dashboard':'/portal/dashboard', icon: LayoutDashboard, label: 'Dashboard' });
    }
    if (role === 'ADMIN') coreItems.push({ path: '/portal/workflows', icon: GitPullRequest, label: 'Workflows' });
    coreItems.push({
      path: '/portal/profile',
      icon: User,
      label: 'Profile',
      subItems: [
        { path: '/portal/profile?tab=personal', label: 'View Your Profile' },
        { path: '/portal/profile?tab=package', label: 'Access Package' },
      ],
    });
    if(role==='ADMIN'||rbacProfile?.scopedResponsibilities?.length) coreItems.push({path:'/portal/institution',icon:Building2,label:'Institution Governance'});
    groups.push({ group: 'Core Portal', items: coreItems });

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

    // 2b. Admissions Desk (ADMISSION)
    if (hasPerm('ADMISSION', 'VIEW') || role === 'ADMISSION' || role === 'ADMIN') {
      groups.push({
        group: 'Admissions',
        items: [
          { path: '/portal/admissions?tab=new', icon: UserPlus, label: 'Admissions Desk', subItems: [
             ...(role==='ADMIN'?[{ path: '/portal/admissions?tab=dashboard', label: 'Admission Dashboard' }]:[]),
             { path: '/portal/admissions?tab=new', label: 'New Application' },
             { path: '/portal/admissions?tab=applications', label: 'All Applications' },
             { path: '/portal/admissions?tab=verification', label: 'Application Verification' },
          ] },
          { path: '/portal/admissions?tab=payments', icon: Wallet, label: 'Admission Finance' },
          { path: '/portal/admissions?tab=enrollment', icon: GraduationCap, label: 'Enrollment & Student IDs' },
        ],
      });
    }

    // 3. Academics & Registration — KL ERP Reference Hierarchy (Role & Package Gated)
    const academicItems = [];
    if (role === "ADMIN" && hasPerm("CURRICULUM", "VIEW")) academicItems.push({ path: "/portal/admin/academic-terms", icon: GraduationCap, label: "Academic Lifecycle" });
    if (hasPerm('STUDENT_RECORDS', 'VIEW') && ['ADMIN','FACULTY'].includes(role)) {
      academicItems.push({
        path: '/portal/student-records?section=list',
        icon: Users,
        label: 'Student Information',
        subItems: [
          { path: '/portal/student-records?section=end-exam', label: 'End Exam Result' },
          { path: '/portal/student-records?section=fees', label: 'Fee Details By RollNo' },
          { path: '/portal/student-records?section=internals', label: 'Internal Exam Marks' },
          { path: '/portal/student-records?section=attendance', label: 'Student Attendance Register' },
          { path: '/portal/student-records?section=attendance-download', label: 'Student Attendance Register Download' },
          { path: '/portal/student-records?section=awards', label: 'Student Awards and Achievements' },
          { path: '/portal/student-records?section=discipline', label: 'Student Discipline Issues' },
          { path: '/portal/student-records?section=fee-verification', label: 'Student Fee Verification' },
          { path: '/portal/student-records?section=list', label: 'Student List' },
          { path: '/portal/student-records?section=profile', label: 'Student Profile' },
          { path: '/portal/student-records?section=hostel', label: 'View Hostel Details' }, { path: '/portal/student-records?section=timetable', label: 'Student Timetable' },
        ],
      });
    }
    if ((hasPerm('CURRICULUM', 'VIEW') || hasPerm('STUDENT_SERVICES', 'VIEW')) && role === 'STUDENT') {
      academicItems.push({
        path: '/portal/klerp/academic_registration?tab=Regular+Course+Registration',
        icon: ClipboardList,
        label: 'Academic Registration',
        subItems: [
          { path: '/portal/klerp/academic_registration?tab=Regular+Course+Registration', label: 'Regular Course Registration' },
          { path: '/portal/klerp/academic_registration?tab=Betterment+Course+Registration', label: 'Betterment Course Registration' },
          { path: '/portal/klerp/academic_registration?tab=Fail%2FReCourse+Registration', label: 'Fail/ReCourse Registration' },
          { path: '/portal/klerp/academic_registration?tab=Detain+Course+Registration', label: 'Detain Course Registration' },
          { path: '/portal/klerp/academic_registration?tab=Certificate+Course+Registration', label: 'Certificate Course Registration' },
        ],
      });
    }
    if (hasPerm('ATTENDANCE', 'VIEW')) {
      const canEditAtt = canMutate('ATTENDANCE');
      academicItems.push({
        path: canEditAtt
          ? '/portal/faculty/attendance'
          : (role === 'STUDENT' ? '/portal/student/attendance' : '/portal/faculty/attendance-roster'),
        icon: CalendarCheck,
        label: canEditAtt ? 'Attendance register (Take)' : 'Attendance register',
      });
    }
    if (['ADMIN','FACULTY'].includes(role) && hasPerm('LMS','VIEW')) { academicItems.push({path:'/portal/lms/instructor/assignments',icon:ClipboardList,label:'Manage Assignments'}); academicItems.push({path:'/portal/klerp/quiz',icon:ClipboardList,label:'Manage Course Quizzes'}); }
    if (hasPerm('CURRICULUM', 'VIEW') || hasPerm('LMS', 'VIEW')) {
      const canEditCurr = canMutate('CURRICULUM');
      const canEditLms = canMutate('LMS');
      if (role === 'STUDENT') {
        academicItems.push({
          path: '/portal/lms/student/courses',
          icon: BookOpen,
          label: 'Courses',
          subItems: [
            { path: '/portal/lms/student/assignments', label: 'Assignments' },
            { path: '/portal/lms/student/courses?type=handouts', label: 'Handouts' },
            { path: '/portal/lms/student/courses', label: 'Material' },
            
            { path: '/portal/lms/courses', label: 'Courses & Subjects' },
          ],
        });
      } else {
        const courseSubItems = [];
        if (hasPerm('CURRICULUM', 'VIEW')) {
          courseSubItems.push({
            path: canEditCurr && role==='ADMIN' ? '/portal/admin/courses' : '/portal/lms/courses',
            label: canEditCurr && role==='ADMIN' ? 'Manage Courses' : 'Courses & Subjects',
          });
        }
        if (hasPerm('LMS', 'VIEW')) {
          courseSubItems.push({
            path: canEditLms ? '/portal/lms/instructor/courses' : '/portal/lms/materials',
            label: canEditLms ? 'LMS Uploads & Assignments' : 'LMS Materials',
          });
        }
        academicItems.push({
          path: courseSubItems[0]?.path || '/portal/lms/courses',
          icon: GraduationCap,
          label: canEditCurr || canEditLms ? 'Course Management' : 'Courses',
          subItems: courseSubItems.length > 1 ? courseSubItems : undefined,
        });
      }
    }
    if (hasPerm('EXAMINATION', 'VIEW')) {
      const canEditExam = canMutate('EXAMINATION');
      if (canEditExam) {
        academicItems.push({
          path: '/portal/faculty/marks',
          icon: FileText,
          label: 'Manage Exams',
          subItems: [
            { path: '/portal/faculty/marks', label: 'Marks & CSV Upload' },
            { path: '/portal/faculty/marks-view', label: 'Marks Ledger' },
          ],
        });
      } else if (role === 'STUDENT') {
        academicItems.push({
          path: '/portal/klerp/exam_section?tab=End+Exam+Result',
          icon: Award,
          label: 'Exam Section',
          subItems: [
            { path: '/portal/klerp/exam_section?tab=End+Exam+Result', label: 'End Exam Result' },
            { path: '/portal/klerp/exam_section?tab=Exam+Seating+Room', label: 'Exam Seating Room' },
            { path: '/portal/klerp/exam_section?tab=In+Sem+Answer+Scripts', label: 'In Sem Answer Scripts' },
            { path: '/portal/klerp/exam_section?tab=Take+an+Exam', label: 'Take an Exam' },
          ],
        });
        academicItems.push({ path: '/portal/exams', icon: QrCode, label: 'Hallticket' });
        academicItems.push({ path: '/portal/student/results', icon: FileText, label: 'My CGPA' });
      } else {
        academicItems.push({ path: '/portal/faculty/marks-view', icon: FileText, label: 'Exam Section' });
      }
    }
    if (hasPerm('TIMETABLE', 'VIEW')) {
      academicItems.push({
        path: '/portal/klerp/timetable',
        icon: Clock,
        label: 'Time Tables',
      });
    }
    if (hasPerm('LMS', 'VIEW') && role === 'STUDENT') {
      academicItems.push({ path: '/portal/klerp/quiz', icon: ClipboardList, label: 'Quizzes' });
    }
    if (academicItems.length > 0) {
      const anyAcademicEdit = ['STUDENT_RECORDS', 'CURRICULUM', 'TIMETABLE', 'ATTENDANCE', 'EXAMINATION', 'LMS']
        .some((m) => hasPerm(m, 'VIEW') && canMutate(m));
      groups.push({
        group: anyAcademicEdit ? 'Academics & Exams (Edit)' : 'Academics & Exams',
        items: academicItems,
      });
    }

    // 4. Campus, Fees & Student Services (Reference KL ERP Names)
    const campusItems = [];
    if (hasPerm('FEES', 'VIEW') && role !== 'ADMISSION') {
      campusItems.push({
        path: '/portal/finance/fees?tab=structure',
        icon: Wallet,
        label: role==='STUDENT' ? 'Fee Payments' : 'Finance & Fee Ledger',
        subItems: [
          { path: '/portal/finance/fees?tab=receipts', label: role==='STUDENT'?'My Payments':'Receipts & Transactions' },
          { path: '/portal/finance/fees?tab=structure', label: 'My SEM Fee Structure' },
          { path: '/portal/finance/fees?tab=receipts&verify=1', label: 'Verify Fee Payment Status online' },
          ...(role === 'STUDENT' ? [
            { path: '/portal/finance/fees?tab=quickpay&head=HOSTEL', label: 'PAY - HOSTEL' },
            { path: '/portal/finance/fees?tab=quickpay&head=TUITION', label: 'PAY - TUITION FEE' },
            { path: '/portal/finance/fees?tab=quickpay&head=END_SEM_EXAM', label: 'PAY - END SEM EXAM FEE' },
            { path: '/portal/finance/fees?tab=quickpay&head=EXAM_CERTIFICATES', label: 'PAY - EXAM SECTION - CERTIFICATES' },
            { path: '/portal/finance/fees?tab=quickpay&head=RE_REGISTRATION', label: 'PAY - RE REGISTRATION FEE' },
            { path: '/portal/finance/fees?tab=quickpay&head=DUES', label: 'PAY - DUES' },
          ] : [
            { path: '/portal/finance/fees?tab=ledger', label: 'Fee Ledger' },
            { path: '/portal/finance/fees?tab=waivers', label: 'Scholarships & Waivers' },
          ]),
        ],
      });
    }
    if (hasPerm('HOSTEL', 'VIEW')) {
      const isHostelManager = hasPerm('HOSTEL', 'APPROVE') || hasPerm('HOSTEL', 'DELETE') || role === 'WARDEN' || role === 'ADMIN';
      campusItems.push(
        isHostelManager
          ? { path: '/portal/services/hostel', icon: Building2, label: 'Hostel Management' }
          : {
              path: '/portal/student/hostel?tab=My+Hostel+Room+Info',
              icon: Building2,
              label: 'Hostel Management',
              subItems: [
                { path: '/portal/student/hostel?tab=Request+Hostel+Enrollment', label: 'Request Hostel Enrollment' },
                { path: '/portal/student/hostel?tab=Room+Registration', label: 'Room Registration' },
                { path: '/portal/student/hostel?tab=Power+Meter+Details', label: 'Power Meter Details' },
                { path: '/portal/student/hostel?tab=Apply+Out+Pass', label: 'Apply Out Pass' },
                { path: '/portal/student/hostel?tab=My+Hostel+Room+Info', label: 'My Hostel Room Info' },
              ],
            }
      );
    }
    if (hasPerm('LIBRARY', 'VIEW')) {
      campusItems.push({
        path: '/portal/services/library?tab=Titles+List',
        icon: BookOpen,
        label: 'Library',
        subItems: [
          { path: '/portal/services/library?tab=My+Book+Borrowings', label: 'My Book Borrowings' },
          { path: '/portal/services/library?tab=My+Dues+History', label: 'My Dues History' },
          { path: '/portal/services/library?tab=Titles+List', label: 'Titles List' },
        ],
      });
    }
    if (hasPerm('TRANSPORT', 'VIEW')) {
      campusItems.push({
        path: '/portal/klerp/transport?tab=Route+Pass',
        icon: Bus,
        label: role==='ADMIN'?'Transport Management':'My Transportation',
        subItems: [
          { path: '/portal/klerp/transport?tab=Route+Pass', label: role==='ADMIN'?'Route Pass Management':'Student Bus Registration' },
          { path: '/portal/klerp/transport?tab=Bus+Timings+%26+Stops', label: role==='ADMIN'?'Bus Routes & Stops':'Student Bus Seat Info' },
        ],
      });
    }
    if (hasPerm('INFRASTRUCTURE', 'VIEW')) {
      campusItems.push({ path: '/portal/klerp/ticketing?tab=Raise+Ticket', icon: HelpCircle, label: 'Ticketing Support' });
    }
    if (hasPerm('STUDENT_SERVICES', 'VIEW')) {
      if(role!=='STUDENT') campusItems.push({path:'/portal/klerp/nodue?tab=Clearance+Queue',icon:CheckSquare,label:'No-Due Clearance Queue'});
      else campusItems.push({
        path: '/portal/klerp/nodue?tab=My+Dues%2FFines',
        icon: CheckSquare,
        label: 'Nodue',
        subItems: [
          { path: '/portal/klerp/nodue?tab=My+Dues%2FFines', label: 'My Dues/Fines' },
          { path: '/portal/klerp/nodue?tab=Apply+for+No+Dues', label: 'Apply for No Dues' },
          { path: '/portal/klerp/nodue?tab=Application+Status', label: 'Application Status' },
        ],
      });
      campusItems.push({ path: '/portal/klerp/registrar_office', icon: Landmark, label: 'Registrar Office' });
      campusItems.push({ path: '/portal/klerp/counselling_diary', icon: MessageSquare, label: 'Counselling Diary' });
      campusItems.push({
        path: '/portal/klerp/clubs?tab=Register+to+Club',
        icon: FolderKanban,
        label: 'Clubs/Activities',
        subItems: [
          { path: '/portal/klerp/clubs?tab=Register+to+Club', label: 'Register to Club' },
          { path: '/portal/klerp/clubs?tab=Club+Events', label: 'Club Events' },
          { path: '/portal/klerp/clubs?tab=My+SIL+Points', label: 'My SIL Points' },
          { path: '/portal/klerp/clubs?tab=Projects%2FConsultations', label: 'Projects/Consultations' },
          { path: '/portal/klerp/clubs?tab=Fellowships%2FInternships', label: 'Fellowships/Internships' },
          { path: '/portal/klerp/clubs?tab=Trainings+List', label: 'Trainings list' },
        ],
      });
      campusItems.push({
        path: '/portal/klerp/crt?tab=CRT+Schedule',
        icon: Briefcase,
        label: 'CRT',
        subItems: [
          { path: '/portal/klerp/crt?tab=CRT+Schedule', label: 'CRT Courses' },
          { path: '/portal/klerp/crt?tab=Training+Attendance', label: 'Attendance' },
          
        ],
      });
      campusItems.push({ path: '/portal/klerp/career_choice', icon: Compass, label: 'Career Choice' });
      campusItems.push({
        path: '/portal/klerp/psychometric?tab=16PF',
        icon: CreditCard,
        label: 'Psychometric Tests',
        subItems: [
          { path: '/portal/klerp/psychometric?tab=16PF', label: 'Test: 16PF' },
          { path: '/portal/klerp/psychometric?tab=REASONING+TEST', label: 'Test: REASONING TEST' },
          { path: '/portal/klerp/psychometric?tab=QUANTITATIVE+APTITUDE', label: 'Test: QUANTITATIVE APTITUDE' },
          { path: '/portal/klerp/psychometric?tab=VERBAL+APTITUDE', label: 'Test: VERBAL APTITUDE' },
          { path: '/portal/klerp/psychometric?tab=MPQ', label: 'Test: MPQ' },
        ],
      });
      campusItems.push({ path: '/portal/klerp/feedback', icon: MessageSquare, label: 'Feedback' });
      if (role === 'STUDENT') {
        campusItems.push({ path: '/portal/klerp/phd_exit_survey', icon: FileText, label: 'Phd Exit Survey Feedback' });
      }
    }
    if (campusItems.length > 0) {
      groups.push({ group: 'Campus & Student Services', items: campusItems });
    }

    return groups;
  };

  const activeMenu = filterRoleMenu(buildDynamicMenu(), rbacProfile);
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
            {!rbacProfile ? (accessError ? <section role="alert" className="rounded-xl border border-red-500/40 p-6"><h1 className="font-bold">Unable to load authorized access</h1><p className="text-sm mt-2">The ERP connection or session is unavailable. Try refreshing your permissions or sign in again.</p><div className="flex gap-3 mt-4"><button onClick={refreshRbac} className="rounded-xl bg-red-600 px-4 py-2">Retry</button><button onClick={handleLogout} className="rounded-xl border px-4 py-2">Sign in again</button></div></section> : <p role="status" className="p-6">Loading authorized access…</p>) : routeAllowed(location.pathname+location.search,rbacProfile) ? <Outlet context={{activeMenu,role}} /> :
              <section role="alert" className="m-6 rounded-xl border border-red-500/40 p-6"><h1 className="text-xl font-bold">Access restricted</h1><p className="mt-2">This page is not available to your assigned role or access package.</p><button className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white" onClick={()=>navigate('/portal/overview')}>Return to home</button></section>}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
