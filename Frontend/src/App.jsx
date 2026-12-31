import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import Login from './pages/Login.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import StudentDirectory from './pages/student/StudentDirectory.jsx';
import HostelRequestPage from './pages/student/HostelRequestPage.jsx';
import StudentAttendance from './pages/student/Attendance';
import StudentResults from './pages/student/Results.jsx';
import AttendanceRosterPage from './pages/faculty/AttendanceRosterPage.jsx';
import MarksLedgerPage from './pages/faculty/MarksLedgerPage.jsx';
import LmsMaterialsViewPage from './pages/lms/LmsMaterialsViewPage.jsx';
import FacultyMarkAttendance from './pages/faculty/MarkAttendance';
import LmsMyCourses from './pages/lms/MyCourses';
import LmsAssignments from './pages/lms/Assignments';
import ManagedAssignments from './pages/lms/ManagedAssignments.jsx';
import LmsCourseList from './pages/lms/CourseList';
import LmsCoursePlayer from './pages/lms/CoursePlayer';
import LmsQuiz from './pages/lms/Quiz';
import LmsInstructorCourses from './pages/lms/InstructorCourses';
import FacultyEnterMarks from './pages/faculty/EnterMarks';
import AdminUserManagement from './pages/admin/Users';
import AdminCourses from './pages/admin/Courses.jsx';
import AcademicTerms from './pages/admin/AcademicTerms.jsx';
import InstitutionWorkspace from './pages/admin/InstitutionWorkspace.jsx';
import QuizWorkspace from './pages/klerp/QuizWorkspace.jsx';
import RbacGovernance from './pages/admin/RbacGovernance.jsx';
import ServiceRegistryPage from './pages/admin/ServiceRegistryPage.jsx';
import AdminReports from './pages/lms/AdminReports.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { RbacProvider } from './context/RbacContext.jsx';
import HomePage from './pages/HomePage.jsx';
import PasswordReset from './pages/PasswordReset.jsx';

import Overview from './pages/Overview';
import Profile from './pages/Profile.jsx';
import AssignmentDetail from './pages/lms/AssignmentDetail.jsx';
import ModuleExplorer from './pages/lms/ModuleExplorer.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import WorkflowsHub from './pages/WorkflowsHub.jsx';
import ExamHub from './pages/academic/ExamHub.jsx';
import AdmissionsFinanceHr from './pages/operations/AdmissionsFinanceHr.jsx';
import AdmissionsPage from './pages/operations/AdmissionsPage.jsx';
import CampusServicesHub from './pages/operations/CampusServicesHub.jsx';
import SpecializedPortals from './pages/operations/SpecializedPortals.jsx';
import StudentOnboarding from './pages/StudentOnboarding.jsx';
import KlerpModulePage from './pages/klerp/KlerpModulePage.jsx';
import AcademicRegistrationPage from './pages/klerp/AcademicRegistrationPage.jsx';
import CounsellingDiaryPage from './pages/klerp/CounsellingDiaryPage.jsx';
import NoDueClearancePage from './pages/klerp/NoDueClearancePage.jsx';
import ExamSectionPage from './pages/klerp/ExamSectionPage.jsx';
import CareerChoicePage from './pages/klerp/CareerChoicePage.jsx';
import ClubsAndActivitiesPage from './pages/klerp/ClubsAndActivitiesPage.jsx';
import TimeTablePage from './pages/klerp/TimeTablePage.jsx';
import CrtTrainingPage from './pages/klerp/CrtTrainingPage.jsx';
import PsychometricTestsPage from './pages/klerp/PsychometricTestsPage.jsx';
import RegistrarOfficePage from './pages/klerp/RegistrarOfficePage.jsx';
import TransportationPage from './pages/klerp/TransportationPage.jsx';
import TicketingSupportPage from './pages/klerp/TicketingSupportPage.jsx';
import FeedbackSurveyPage from './pages/klerp/FeedbackSurveyPage.jsx';
import FeePaymentsPage from './pages/operations/FeePaymentsPage.jsx';
import HostelPage from './pages/operations/HostelPage.jsx';
import LibraryPage from './pages/operations/LibraryPage.jsx';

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
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/student-onboarding" element={<StudentOnboarding />} />
          <Route path="/register" element={<Navigate to="/login" replace />} />
          <Route path="/forgot-password" element={<PasswordReset />} />
          <Route path="/reset-password" element={<PasswordReset />} />
          
          <Route path="/portal/*" element={<DashboardLayout />}>
            <Route index element={<PortalIndex />} />
            <Route path="overview" element={<Overview />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="analytics" element={<DashboardPage />} />
            <Route path="workflows" element={<WorkflowsHub />} />
            <Route path="exams" element={<ExamHub />} />
            <Route path="admissions" element={<AdmissionsPage />} />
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
            <Route path="klerp/ticketing" element={<TicketingSupportPage />} />
            <Route path="klerp/feedback" element={<FeedbackSurveyPage />} />
            <Route path="klerp/phd_exit_survey" element={<FeedbackSurveyPage />} />
            <Route path="klerp/quiz" element={<QuizWorkspace />} />
            <Route path="klerp/:moduleKey" element={<KlerpModulePage />} />
            <Route path="profile" element={<Profile />} />
            <Route path="student-records" element={<StudentDirectory />} />
            <Route path="student/academic" element={<Navigate to="/portal/lms/courses" replace />} />
            <Route path="student/attendance" element={<StudentAttendance />} />
            <Route path="student/results" element={<StudentResults />} />
            <Route path="student/hostel" element={<HostelRequestPage />} />

            <Route path="faculty/attendance" element={<FacultyMarkAttendance />} />
            <Route path="faculty/attendance-roster" element={<AttendanceRosterPage />} />
            <Route path="faculty/marks" element={<FacultyEnterMarks />} />
            <Route path="faculty/marks-view" element={<MarksLedgerPage />} />

            <Route path="admin/dashboard" element={<DashboardPage />} />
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
        <Analytics />
        <SpeedInsights />
      </Router>
      </RbacProvider>
    </ThemeProvider>
  );
}

export default App;
