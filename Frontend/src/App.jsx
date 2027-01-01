import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import Login from './pages/Login.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
const StudentDirectory = lazy(() => import('./pages/student/StudentDirectory.jsx'));
const HostelRequestPage = lazy(() => import('./pages/student/HostelRequestPage.jsx'));
const StudentAttendance = lazy(() => import('./pages/student/Attendance'));
const StudentDigitalTwin = lazy(() => import('./pages/student/DigitalTwin.jsx'));
const StudentResults = lazy(() => import('./pages/student/Results.jsx'));
const AttendanceRosterPage = lazy(() => import('./pages/faculty/AttendanceRosterPage.jsx'));
const MarksLedgerPage = lazy(() => import('./pages/faculty/MarksLedgerPage.jsx'));
const LmsMaterialsViewPage = lazy(() => import('./pages/lms/LmsMaterialsViewPage.jsx'));
const FacultyMarkAttendance = lazy(() => import('./pages/faculty/MarkAttendance'));
const LmsMyCourses = lazy(() => import('./pages/lms/MyCourses'));
const LmsAssignments = lazy(() => import('./pages/lms/Assignments'));
const ManagedAssignments = lazy(() => import('./pages/lms/ManagedAssignments.jsx'));
const LmsCourseList = lazy(() => import('./pages/lms/CourseList'));
const LmsCoursePlayer = lazy(() => import('./pages/lms/CoursePlayer'));
const LmsQuiz = lazy(() => import('./pages/lms/Quiz'));
const LmsInstructorCourses = lazy(() => import('./pages/lms/InstructorCourses'));
const FacultyEnterMarks = lazy(() => import('./pages/faculty/EnterMarks'));
const AdminUserManagement = lazy(() => import('./pages/admin/Users'));
const AdminCourses = lazy(() => import('./pages/admin/Courses.jsx'));
const AcademicTerms = lazy(() => import('./pages/admin/AcademicTerms.jsx'));
const InstitutionWorkspace = lazy(() => import('./pages/admin/InstitutionWorkspace.jsx'));
const QuizWorkspace = lazy(() => import('./pages/klerp/QuizWorkspace.jsx'));
const RbacGovernance = lazy(() => import('./pages/admin/RbacGovernance.jsx'));
const MessagesPage = lazy(() => import('./pages/common/MessagesPage.jsx'));
const ServiceRegistryPage = lazy(() => import('./pages/admin/ServiceRegistryPage.jsx'));
const AdminReports = lazy(() => import('./pages/lms/AdminReports.jsx'));
import { ThemeProvider } from './context/ThemeContext.jsx';
import { RbacProvider } from './context/RbacContext.jsx';
import HomePage from './pages/HomePage.jsx';
const PasswordReset = lazy(() => import('./pages/PasswordReset.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const AccountRequests = lazy(() => import('./pages/operations/AccountRequests.jsx'));

const Overview = lazy(() => import('./pages/Overview'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const AssignmentDetail = lazy(() => import('./pages/lms/AssignmentDetail.jsx'));
const ModuleExplorer = lazy(() => import('./pages/lms/ModuleExplorer.jsx'));
const WorkflowsHub = lazy(() => import('./pages/WorkflowsHub.jsx'));
const ExamHub = lazy(() => import('./pages/academic/ExamHub.jsx'));
const AdmissionsFinanceHr = lazy(() => import('./pages/operations/AdmissionsFinanceHr.jsx'));
const AdmissionsPage = lazy(() => import('./pages/operations/AdmissionsPage.jsx'));
const CampusServicesHub = lazy(() => import('./pages/operations/CampusServicesHub.jsx'));
const SpecializedPortals = lazy(() => import('./pages/operations/SpecializedPortals.jsx'));
const StudentOnboarding = lazy(() => import('./pages/StudentOnboarding.jsx'));
const KlerpModulePage = lazy(() => import('./pages/klerp/KlerpModulePage.jsx'));
const AcademicRegistrationPage = lazy(() => import('./pages/klerp/AcademicRegistrationPage.jsx'));
const CounsellingDiaryPage = lazy(() => import('./pages/klerp/CounsellingDiaryPage.jsx'));
const NoDueClearancePage = lazy(() => import('./pages/klerp/NoDueClearancePage.jsx'));
const ExamSectionPage = lazy(() => import('./pages/klerp/ExamSectionPage.jsx'));
const CareerChoicePage = lazy(() => import('./pages/klerp/CareerChoicePage.jsx'));
const ClubsAndActivitiesPage = lazy(() => import('./pages/klerp/ClubsAndActivitiesPage.jsx'));
const TimeTablePage = lazy(() => import('./pages/klerp/TimeTablePage.jsx'));
const CrtTrainingPage = lazy(() => import('./pages/klerp/CrtTrainingPage.jsx'));
const PsychometricTestsPage = lazy(() => import('./pages/klerp/PsychometricTestsPage.jsx'));
const RegistrarOfficePage = lazy(() => import('./pages/klerp/RegistrarOfficePage.jsx'));
const TransportationPage = lazy(() => import('./pages/klerp/TransportationPage.jsx'));
const StudentActivitiesQueue = lazy(() => import('./pages/klerp/StudentActivitiesQueue.jsx'));
const InfrastructurePage = lazy(() => import('./pages/klerp/InfrastructurePage.jsx'));
const TicketingSupportPage = lazy(() => import('./pages/klerp/TicketingSupportPage.jsx'));
const FeedbackSurveyPage = lazy(() => import('./pages/klerp/FeedbackSurveyPage.jsx'));
const FeePaymentsPage = lazy(() => import('./pages/operations/FeePaymentsPage.jsx'));
const HostelPage = lazy(() => import('./pages/operations/HostelPage.jsx'));
const LibraryPage = lazy(() => import('./pages/operations/LibraryPage.jsx'));

const PortalIndex = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return <Navigate to="/login" />;
  
  return <Navigate to="/portal/overview" />;
};

function App() {
  return (
    <ThemeProvider>
      <RbacProvider>
      <Router>
        <Suspense fallback={<div className="min-h-screen grid place-items-center" role="status">Loading…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/student-onboarding" element={<StudentOnboarding />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<PasswordReset />} />
          <Route path="/reset-password" element={<PasswordReset />} />
          
          <Route path="/portal/*" element={<DashboardLayout />}>
            <Route index element={<PortalIndex />} />
            <Route path="overview" element={<Overview />} />
            <Route path="dashboard" element={<Navigate to="/portal/overview" replace />} />
            <Route path="analytics" element={<Navigate to="/portal/overview" replace />} />
            <Route path="workflows" element={<WorkflowsHub />} />
            <Route path="exams" element={<ExamHub />} />
            <Route path="admissions" element={<AdmissionsPage />} />
            <Route path="account-requests" element={<AccountRequests />} />
            <Route path="operations" element={<AdmissionsFinanceHr />} />
            <Route path="finance/fees" element={<FeePaymentsPage />} />
            <Route path="services" element={<CampusServicesHub />} />
            <Route path="services/hostel" element={<HostelPage />} />
            <Route path="services/library" element={<LibraryPage />} />
            <Route path="specialized" element={<SpecializedPortals />} />
            <Route path="klerp/academic_registration" element={<AcademicRegistrationPage />} />
            <Route path="klerp/counselling_diary" element={<CounsellingDiaryPage />} />
            <Route path="klerp/nodue" element={<NoDueClearancePage />} />
            <Route path="klerp/exam_section" element={<ExamSectionPage />} />
            <Route path="klerp/career_choice" element={<CareerChoicePage />} />
            <Route path="klerp/clubs" element={<ClubsAndActivitiesPage />} />
            <Route path="klerp/timetable" element={<TimeTablePage />} />
            <Route path="klerp/crt" element={<CrtTrainingPage />} />
            <Route path="klerp/psychometric" element={<PsychometricTestsPage />} />
            <Route path="klerp/registrar_office" element={<RegistrarOfficePage />} />
            <Route path="klerp/transport" element={<TransportationPage />} />
            <Route path="klerp/activity-review" element={<StudentActivitiesQueue />} />
            <Route path="klerp/infra_software" element={<InfrastructurePage />} />
            <Route path="klerp/ticketing" element={<TicketingSupportPage />} />
            <Route path="klerp/feedback" element={<FeedbackSurveyPage />} />
            <Route path="klerp/phd_exit_survey" element={<FeedbackSurveyPage />} />
            <Route path="klerp/quiz" element={<QuizWorkspace />} />
            <Route path="klerp/:moduleKey" element={<KlerpModulePage />} />
            <Route path="profile" element={<Profile />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="student-records" element={<StudentDirectory />} />
            <Route path="student/academic" element={<Navigate to="/portal/lms/courses" replace />} />
            <Route path="student/digital-twin" element={<StudentDigitalTwin />} />
            <Route path="student/attendance" element={<StudentAttendance />} />
            <Route path="student/results" element={<StudentResults />} />
            <Route path="student/hostel" element={<HostelRequestPage />} />

            <Route path="faculty/attendance" element={<FacultyMarkAttendance />} />
            <Route path="faculty/attendance-roster" element={<AttendanceRosterPage />} />
            <Route path="faculty/marks" element={<FacultyEnterMarks />} />
            <Route path="faculty/marks-view" element={<MarksLedgerPage />} />

            <Route path="admin/dashboard" element={<Navigate to="/portal/overview" replace />} />
            <Route path="admin/users" element={<AdminUserManagement />} />
            <Route path="admin/courses" element={<AdminCourses />} />
            <Route path="admin/academic-terms" element={<AcademicTerms />} />
            <Route path="institution" element={<InstitutionWorkspace />} />
            <Route path="admin/rbac" element={<RbacGovernance />} />
            <Route path="admin/services" element={<ServiceRegistryPage />} />

            <Route path="lms/admin/reports" element={<AdminReports />} />
            <Route path="lms/courses" element={<LmsCourseList />} />
            <Route path="lms/materials" element={<LmsMaterialsViewPage />} />
            <Route path="lms/student/courses" element={<LmsMyCourses />} />
            <Route path="lms/student/assignments" element={<ManagedAssignments />} />
            <Route path="lms/instructor/assignments" element={<ManagedAssignments />} />
            <Route path="lms/global/courses" element={<LmsCourseList />} />
            <Route path="lms/module/:id" element={<ModuleExplorer />} />
            <Route path="lms/assignment/:id" element={<AssignmentDetail />} />
            <Route path="lms/player/:id" element={<LmsCoursePlayer />} />
            <Route path="lms/quiz/:id" element={<LmsQuiz />} />
            <Route path="lms/instructor/courses" element={<LmsInstructorCourses />} />
          </Route>
        </Routes>
        </Suspense>
        <Analytics />
        <SpeedInsights />
      </Router>
      </RbacProvider>
    </ThemeProvider>
  );
}

export default App;
