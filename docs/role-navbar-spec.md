```text
# MASTER PROMPT — COMPLETE ENTERPRISE UNIVERSITY ERP SYSTEM

Act as a Senior Enterprise Software Architect, University ERP Domain Expert, Full-Stack Developer, Database Architect, Business Workflow Engineer, UI/UX Designer, RBAC Specialist and Quality Assurance Engineer.

Your task is to inspect, improve, integrate and complete my existing University ERP application into a fully functional, enterprise-level, interconnected University Management System inspired by KL University ERP's functional structure.

The most important requirement is that every role, navbar, submenu, component, subcomponent, button, permission, approval and database operation must be connected through real university business workflows.

The ERP must manage the complete university lifecycle from admission to graduation and alumni management.

Do not create disconnected components, static dashboards, dummy buttons, fake approvals, frontend-only operations or independent modules without proper business connections.

Implement actual frontend functionality, backend APIs, database persistence, permissions, validation, approval workflows, notifications, audit history and real-time synchronization.

Preserve and improve my existing application.

================================================================
01. EXISTING PROJECT ANALYSIS
================================================================

Before implementing anything, inspect the complete repository.

Analyze:

- Existing React frontend.
- Existing Java Spring Boot backend.
- Existing database.
- Existing entities.
- Existing controllers.
- Existing repositories.
- Existing services.
- Authentication.
- Spring Security.
- AccessPackageService.java.
- Existing role permissions.
- DashboardLayout.jsx.
- SidebarNav.jsx.
- App.jsx.
- Existing workflow engine.
- Existing event bus and event outbox.
- Existing API Gateway.
- Eureka Service Registry.
- Razorpay payment integration.
- Existing frontend routes.
- Existing query parameter-based navigation.
- Existing automated tests.
- Current API endpoints.
- Existing business logic.

Preserve all working existing functionality.

Reuse the existing components wherever possible.

Inspect the implementation before creating replacement components.

Extend incomplete modules and connect their dependencies.

Preserve existing roles:

ADMIN
STUDENT
FACULTY
WARDEN
ADMISSION

Preserve the existing access packages and their compatibility.

Introduce additional configurable roles and responsibilities wherever required.

Continue using the existing technology stack:

Frontend:
- React.js
- Existing styling framework
- Existing component architecture
- React Router
- Existing API integration mechanism

Backend:
- Java Spring Boot
- Spring Security
- Spring Data JPA
- Existing relational database
- API Gateway
- Eureka Service Discovery
- Workflow Engine
- Event Bus
- Razorpay

Maintain backward compatibility with existing database records and APIs.

================================================================
02. UNIVERSAL COMPONENT DEVELOPMENT STANDARD
================================================================

Every single component and subcomponent must contain:

1. Page title.
2. Page description.
3. Breadcrumb navigation.
4. Authorized roles.
5. Access scope.
6. Academic year selector where applicable.
7. Semester selector where applicable.
8. Department selector where applicable.
9. Programme selector.
10. Section selector.
11. Search functionality.
12. Advanced filters.
13. Data table.
14. Pagination.
15. Sorting.
16. Status indicators.
17. Action buttons.
18. Form validation.
19. Approval conditions.
20. Rejection conditions.
21. Prerequisite validation.
22. Feature unlock conditions.
23. Connected backend APIs.
24. Database persistence.
25. Previous dependent component.
26. Next dependent component.
27. Workflow timeline.
28. Notification triggers.
29. Audit history.
30. Reports and downloads.
31. Loading states.
32. Empty states.
33. Error handling.
34. Responsive layout.
35. Permission-based visibility.
36. Read-only modes.
37. Historical records.
38. Correction workflow.
39. Cancellation workflow.
40. Automated tests.

Every component must answer the following business questions:

- Who can open this page?
- Who can view this information?
- Who can create records?
- Who can edit records?
- Who can verify records?
- Who can approve records?
- Who can reject records?
- Who can reopen records?
- Who can publish records?
- Who can grant access?
- Who can revoke access?
- Who receives the request?
- What happens after submission?
- What happens after approval?
- What happens after rejection?
- Which component becomes available?
- Which component remains locked?
- Which database records change?
- Which dashboard updates?
- Which notification is generated?
- Which downstream processes are triggered?

Do not leave any component without a defined business workflow.

================================================================
03. COMPLETE ROLE HIERARCHY
================================================================

Implement the following roles through dynamic access packages:

01. SUPER_ADMIN
02. UNIVERSITY_ADMIN / ADMIN
03. DEAN
04. HOD
05. PROGRAM_COORDINATOR
06. ACADEMIC_COORDINATOR
07. COURSE_COORDINATOR
08. FACULTY_ADVISOR
09. CLASS_INCHARGE
10. FACULTY
11. ADMISSION_OFFICER / ADMISSION
12. FINANCE_OFFICER
13. ACCOUNTANT
14. EXAM_CONTROLLER
15. EXAM_COORDINATOR
16. REGISTRAR
17. LIBRARIAN
18. WARDEN
19. HOSTEL_MANAGER
20. TRANSPORT_MANAGER
21. PLACEMENT_OFFICER
22. CRT_TRAINER
23. COUNSELLOR
24. CLUB_COORDINATOR
25. HR_MANAGER
26. INFRASTRUCTURE_MANAGER
27. SUPPORT_AGENT
28. SECURITY_OFFICER
29. STUDENT
30. PARENT
31. ALUMNI

Support multiple roles for a single user.

Example:

One faculty member can simultaneously be:

- Faculty.
- Faculty Advisor.
- Class Incharge.
- Course Coordinator.
- Counsellor.

Each responsibility must have independent permissions and scope.

Provide an authorized role switcher.

Do not allow users to switch into roles that have not been assigned.

================================================================
04. ROLE-BASED ACCESS CONTROL SYSTEM
================================================================

Implement these permissions:

VIEW
VIEW_OWN
VIEW_ASSIGNED
VIEW_SECTION
VIEW_DEPARTMENT
VIEW_CAMPUS
VIEW_ALL
CREATE
EDIT
DELETE
ARCHIVE
SUBMIT
APPROVE
REJECT
RETURN
VERIFY
ASSIGN
ALLOCATE
AUTHORIZE
REVOKE
DELEGATE
OPEN
CLOSE
LOCK
UNLOCK
PUBLISH
UNPUBLISH
IMPORT
EXPORT
DOWNLOAD
UPLOAD
REOPEN
CANCEL
RESTORE
MANAGE
AUDIT

Permissions must operate at five levels:

Level 1:
Module access.

Level 2:
Component and submenu access.

Level 3:
Individual button and action access.

Level 4:
Record-level and field-level access.

Level 5:
Workflow-based and time-based access.

Example:

A faculty member can view Attendance Management but can take attendance only for assigned classes.

A faculty advisor can authorize registration only for assigned students.

A student can view Academic Registration but cannot submit registration until eligibility conditions are satisfied.

Implement access restrictions based on:

- University.
- Campus.
- School.
- Department.
- Programme.
- Regulation.
- Batch.
- Academic year.
- Semester.
- Section.
- Course.
- Course offering.
- Assigned faculty.
- Assigned students.
- Assigned hostel.
- Assigned service.
- Record ownership.
- Application status.
- Configured dates.

Implement access delegation:

SUPER_ADMIN:
Can configure all authorized role packages and delegation boundaries.

ADMIN:
Can assign institutional responsibilities within delegated authority.

DEAN:
Can assign authorized departmental and school-level responsibilities.

HOD:
Can assign faculty, faculty advisors, course coordinators and class incharges within the department.

PROGRAM_COORDINATOR:
Can assign authorized programme-level responsibilities.

FACULTY_ADVISOR:
Can authorize assigned students for academic registration after required checks.

FACULTY:
Can release assigned course materials, assessments and permitted academic access.

FINANCE_OFFICER:
Can approve financial clearance, concessions and authorized payment exceptions.

EXAM_CONTROLLER:
Can authorize examination processes and result publication.

WARDEN:
Can authorize hostel-related access and out passes.

REGISTRAR:
Can authorize official institutional documents.

Distinguish between:

- Granting permanent role permissions.
- Assigning academic responsibilities.
- Approving individual applications.
- Unlocking a specific student feature.
- Releasing published content.
- Granting temporary access.

A faculty member authorizing student registration must never receive the ability to modify student role packages.

All permissions must be enforced by the backend.

================================================================
05. UNIVERSAL BUTTON ACTION DICTIONARY
================================================================

Implement the following common button behavior across all components.

CREATE / ADD NEW:
Open a validated creation form.
Save a new authorized database record.

SAVE:
Validate fields and persist changes.

SAVE DRAFT:
Save incomplete information without starting approval.

SUBMIT:
Validate required conditions.
Change status to SUBMITTED.
Create workflow instance.
Assign the responsible reviewer.
Send notification.

EDIT:
Load editable information.
Allow only permitted fields.
Preserve previous values.

VIEW:
Open detailed record information in authorized read-only mode.

VIEW DETAILS:
Open complete related record with tabs, status and history.

VERIFY:
Check submitted information against authoritative records.
Record verifier, date, time and remarks.

APPROVE:
Validate current workflow stage.
Record approval.
Move to next stage or complete workflow.
Trigger applicable downstream operations.

REJECT:
Require rejection reason.
Update application status.
Notify applicant.
Prevent unauthorized downstream activation.

RETURN FOR CORRECTION:
Require correction remarks.
Unlock permitted fields for the applicant.
Allow resubmission.

RESUBMIT:
Validate corrected information.
Return application to the appropriate reviewer.

AUTHORIZE:
Grant the specific workflow entitlement after validation.

REVOKE:
Remove authorized entitlement through a controlled process.
Require reason.
Recalculate dependent eligibility.

OPEN:
Activate a configured application or registration window.

CLOSE:
Prevent new submissions after closure.
Preserve already submitted records.

LOCK:
Prevent unauthorized modifications.

UNLOCK:
Allow authorized corrections for a configured period.

PUBLISH:
Make approved information visible to the intended audience.

UNPUBLISH:
Withdraw permitted published information through an audited process.

ASSIGN:
Assign a user, department, course or responsibility.

ALLOCATE:
Allocate available institutional resources after capacity validation.

REASSIGN:
Transfer responsibility while preserving assignment history.

DELEGATE:
Grant limited authorized responsibilities with scope and expiry.

IMPORT:
Upload CSV or Excel.
Validate structure.
Preview valid and invalid rows.
Confirm import.

EXPORT:
Download authorized filtered records.

DOWNLOAD:
Generate the authorized document or file.

PRINT:
Generate a print-friendly document.

DELETE:
Check dependencies and authorization.
Request confirmation.
Prefer archival where institutional history must be preserved.

ARCHIVE:
Move inactive records into historical access.

RESTORE:
Restore an eligible archived record.

CANCEL:
Cancel eligible requests.
Release reservations and reconcile dependent operations.

REOPEN:
Reopen completed or locked processes through authorized approval.

PAY NOW:
Open payment checkout for the selected invoice.

VERIFY PAYMENT:
Retrieve authoritative payment status from the backend.

GENERATE:
Create the applicable document, schedule, invoice or report.

SEND REMINDER:
Send notification to pending responsible users.

VIEW HISTORY:
Display chronological action history.

TRACK STATUS:
Display complete workflow timeline.

RESOLVE:
Navigate directly to the component responsible for the blocking condition.

BULK APPROVE:
Validate each selected record independently.
Approve eligible records.
Report unsuccessful records.

BULK REJECT:
Require reasons.
Process authorized records individually.

REFRESH:
Retrieve current authoritative backend data.

RESET FILTERS:
Clear applied filters.

Every additional button discovered in the existing application must receive a documented and implemented action.

Do not leave placeholder onClick functions.

================================================================
06. COMMON NAVBAR FOR ALL AUTHORIZED ROLES
================================================================

Every role receives the following core navigation, subject to permissions.

HOME
- Overview.
- Quick Actions.
- Recent Activity.
- Announcements.
- Upcoming Events.

DASHBOARD
- Role-specific statistics.
- Pending actions.
- Important deadlines.
- Personal calendar.
- Recent notifications.

ERP WORKFLOWS
- My Applications.
- Pending My Approval.
- Assigned to Me.
- Returned for Correction.
- Approved Applications.
- Rejected Applications.
- Completed Applications.
- Application History.
- University Lifecycle where authorized.

PROFILE
- View Your Profile.
- Personal Information.
- Contact Details.
- Academic or Employment Details.
- Documents.
- Change Password.
- Active Sessions.
- Live Date and Day Operations.

NOTIFICATIONS
- All Notifications.
- Unread Notifications.
- Academic Notifications.
- Financial Notifications.
- Workflow Notifications.
- Circulars.

SETTINGS
- Account Preferences.
- Notification Preferences.
- Accessibility Preferences.
- Authorized Role Switcher.

HELP AND SUPPORT
- Raise Ticket.
- My Tickets.
- FAQs.
- Contact Support.

LOGOUT

Implement dynamic navbar generation using:

DashboardLayout.jsx
SidebarNav.jsx
App.jsx
AccessPackageService.java

Ensure correct active menu highlighting for query-based sibling routes.

================================================================
07. SUPER ADMIN COMPLETE NAVBAR
================================================================

CORE PORTAL

SYSTEM ADMINISTRATION
- University Management.
- Campus Management.
- Institution Settings.
- Department Management.
- Academic Configuration.
- Financial Configuration.

USER GOVERNANCE
- All Users.
- Create User.
- Role Management.
- Packages and Permissions.
- Custom Access Packages.
- Permission Matrix.
- Access Delegation.
- Temporary Permissions.
- Suspended Accounts.
- Session Management.
- Access History.

WORKFLOW MANAGEMENT
- Workflow Templates.
- Approval Hierarchy.
- Conditional Approvals.
- Department Mapping.
- Escalation Rules.
- Workflow Monitoring.
- Event Outbox.
- Failed Events.

SYSTEM SERVICES
- Eureka Services.
- API Gateway Health.
- Backend Health.
- Integration Status.
- Payment Integration.
- Notification Integration.
- Scheduled Jobs.
- System Logs.

DATABASE AND AUDIT
- Audit Logs.
- Data Import.
- Data Export.
- Backup Configuration.
- Migration History.
- Data Retention.

REPORTS
- University Reports.
- Financial Reports.
- Academic Reports.
- User Activity.
- System Performance.

ALL AUTHORIZED UNIVERSITY MODULES

Buttons and actions:

Create University:
Create institutional master record.

Create Admin:
Create administrator and assign authorized scope.

Create Package:
Create configurable access package.

Clone Package:
Duplicate an existing package for modification.

Assign Package:
Activate permissions for selected user.

Preview Access:
Show effective navbar, actions and restrictions.

Grant Permission:
Grant authorized action within permitted scope.

Revoke Permission:
Remove permission and refresh effective access.

Configure Workflow:
Define approval stages, responsible roles and conditions.

Enable Module:
Activate module for selected packages.

Disable Module:
Prevent new operations while preserving historical data.

Retry Event:
Retry eligible failed event without duplicate business effects.

View Audit:
Display complete authorized audit history.

Super Admin actions must never silently overwrite official financial or academic history.

================================================================
08. UNIVERSITY ADMIN COMPLETE NAVBAR
================================================================

CORE PORTAL

ADMINISTRATION
- User Management.
- Packages and Permissions.
- University Details.
- Campus Management.
- School Management.
- Department Management.
- Programme Management.
- Specialization Management.
- Regulation Management.
- Academic Year.
- Semester Management.
- Batch Management.
- Section Management.
- Academic Calendar.
- Holiday Management.
- Classroom Management.
- Laboratory Management.
- Building Management.

ADMISSIONS
- Admissions Desk.
- Application List.
- Document Verification.
- Seat Matrix.
- Programme Allocation.
- Admission Confirmation.
- Admission Reports.

STUDENT MANAGEMENT
- Student List.
- Student Profile.
- Student Enrollment.
- Student Information.
- Student Section Allocation.
- Student Transfer.
- Student Promotion.
- Student Suspension.
- Student Discipline.
- Student Documents.
- Student History.

FACULTY MANAGEMENT
- Faculty List.
- Add Faculty.
- Faculty Profile.
- Department Allocation.
- Course Allocation.
- Faculty Advisor Allocation.
- Class Incharge Allocation.
- Faculty Workload.
- Faculty Leave.
- Substitute Faculty.

ACADEMICS
- Curriculum.
- Course Master.
- Course Offerings.
- Academic Registration.
- Registration Authorization.
- Registration Monitoring.
- Attendance Management.
- Timetable.
- LMS.
- Academic Progression.

EXAMINATION MANAGEMENT
- Examination Cycles.
- Exam Registration.
- Hall Tickets.
- Examination Seating.
- Marks Ledger.
- Results.
- Revaluation.
- Backlogs.

FINANCE
- Fee Structure.
- Student Fee Ledger.
- Fee Payments.
- Fee Verification.
- Waivers.
- Refunds.
- Collection Reports.

CAMPUS SERVICES
- Hostel Management.
- Library.
- Transportation.
- Infrastructure.
- Ticketing.
- No Dues.
- Registrar Office.

STUDENT DEVELOPMENT
- Counselling Diary.
- Clubs and Activities.
- CRT.
- Career Choice.
- Psychometric Tests.
- Placements.
- Feedback.

SYSTEM MONITORING
- Eureka Services.
- Workflow Monitoring.
- Reports.
- Audit History.

Admin buttons:

Create Academic Year:
Make academic year available for semester configuration.

Create Semester:
Create semester within academic year.

Activate Semester:
Enable configured semester operations.

Create Section:
Create section with capacity and programme mapping.

Assign HOD:
Activate departmental management responsibilities.

Assign Faculty:
Enable assigned academic responsibilities.

Open Registration Window:
Allow eligible students to register during configured dates.

Close Registration Window:
Prevent new registrations.

Promote Students:
Move academically eligible students to the next semester.

Generate Report:
Generate filtered institutional report.

Archive Semester:
Preserve historical information and prevent routine changes.

Admin must respect configured approval separation for marks, payments, certificates and sensitive records.

================================================================
09. DEAN COMPLETE NAVBAR
================================================================

CORE PORTAL

SCHOOL MANAGEMENT
- School Overview.
- Departments.
- Programme Overview.
- Department Heads.
- Faculty Strength.
- Student Strength.

ACADEMIC GOVERNANCE
- Curriculum Approval.
- Course Offering Approval.
- Academic Calendar Review.
- Regulation Review.
- Academic Policy.
- Credit Structure.
- Department Performance.

APPROVALS
- HOD Requests.
- Faculty Workload Exceptions.
- Academic Exceptions.
- Registration Exceptions.
- Student Appeals.
- ConDonation Review.
- Disciplinary Appeals.
- Graduation Recommendations.

REPORTS
- Department Comparison.
- Student Performance.
- Faculty Performance.
- Attendance Reports.
- Examination Reports.
- Academic Progression.

Dean actions:

Approve Curriculum:
Allow approved curriculum to be used for course offerings.

Approve Academic Exception:
Activate the specific approved exception.

Return Proposal:
Send proposal back to HOD with remarks.

Approve Additional Course:
Allow department to configure authorized additional offerings.

Review Department:
Display authorized department analytics.

Escalate:
Forward exceptional cases to university authority.

================================================================
10. HOD COMPLETE NAVBAR
================================================================

CORE PORTAL

DEPARTMENT
- Department Overview.
- Department Profile.
- Programme List.
- Batch List.
- Section List.
- Faculty List.
- Student List.

FACULTY MANAGEMENT
- Assign Faculty.
- Assign Course Coordinator.
- Assign Faculty Advisor.
- Assign Class Incharge.
- Assign Counsellor.
- Workload Management.
- Faculty Leave Approval.
- Substitute Faculty.

ACADEMIC MANAGEMENT
- Curriculum.
- Course Master.
- Semester Course Offerings.
- Course Allocation.
- Section Allocation.
- Elective Management.
- Credit Configuration.
- Course Capacity.
- Academic Calendar.
- Timetable Approval.

STUDENT REGISTRATION
- Registration Eligibility.
- Faculty Authorization Status.
- Registration Progress.
- Pending Registration.
- Registration Exceptions.
- Add/Drop Requests.
- Re-Registration Requests.
- Detention Registration.

ATTENDANCE
- Department Attendance.
- Course Attendance.
- Attendance Shortage.
- Attendance Corrections.
- Faculty Attendance Submission.
- Condonation Applications.

EXAMINATION
- Internal Marks Verification.
- Marks Corrections.
- Assessment Progress.
- Exam Eligibility.
- Backlog Analysis.
- Student Performance.

APPROVALS
- Academic Requests.
- Faculty Requests.
- Student Requests.
- Discipline Cases.
- Internship Requests.
- Department No Dues.
- Graduation Eligibility.

REPORTS

HOD action mapping:

Create Course Offering:
Create semester-specific course offering.

Assign Course Coordinator:
Unlock course-level management for selected faculty.

Assign Faculty:
Unlock instructor LMS, attendance and marks for assigned offering.

Assign Faculty Advisor:
Unlock student verification and authorization for assigned students.

Assign Class Incharge:
Unlock section monitoring.

Assign Counsellor:
Unlock assigned counselling records.

Approve Timetable:
Allow timetable publication according to university policy.

Approve Attendance Correction:
Release approved correction for recalculation.

Approve Condonation:
Complete the HOD approval stage.

Approve Internal Marks:
Forward marks to examination authority.

Approve Registration Exception:
Unlock only the approved registration exception.

Approve Department Clearance:
Complete department section of No Dues.

================================================================
11. PROGRAM COORDINATOR COMPLETE NAVBAR
================================================================

CORE PORTAL

PROGRAMME MANAGEMENT
- Programme Overview.
- Regulations.
- Curriculum.
- Credit Structure.
- Programme Outcomes.
- Programme Courses.
- Batch Mapping.
- Semester Mapping.

COURSE MANAGEMENT
- Compulsory Subjects.
- Professional Electives.
- Open Electives.
- Laboratory Courses.
- Certificate Courses.
- Prerequisites.
- Course Equivalence.

STUDENT PROGRESSION
- Credit Completion.
- Backlogs.
- Detained Students.
- Promotion Eligibility.
- Graduation Eligibility.

APPROVALS
- Curriculum Proposals.
- Programme Registration Exceptions.
- Course Substitutions.
- Credit Transfers.

Actions:

Create Curriculum:
Create draft curriculum.

Add Subject:
Map existing course to programme and semester.

Set Prerequisite:
Configure subject eligibility.

Submit Curriculum:
Send curriculum to HOD or Dean.

Approve Course Equivalence:
Enable approved alternative course.

Verify Credits:
Calculate student credit fulfillment.

Recommend Graduation:
Forward eligible students to graduation approval.

================================================================
12. ACADEMIC COORDINATOR COMPLETE NAVBAR
================================================================

CORE PORTAL

ACADEMIC OPERATIONS
- Academic Calendar.
- Semester Setup.
- Registration Windows.
- Academic Deadlines.
- Working Days.
- Holidays.
- Course Offerings.
- Registration Monitoring.

TIMETABLE MANAGEMENT
- Time Slots.
- Classroom Allocation.
- Laboratory Allocation.
- Faculty Availability.
- Timetable Generator.
- Conflict Detection.
- Draft Timetable.
- Published Timetable.
- Rescheduling.
- Extra Classes.
- Substitute Classes.

ACADEMIC MONITORING
- Unregistered Students.
- Faculty Authorization Pending.
- Course Capacity.
- Attendance Submission.
- Registration Reports.

Actions:

Configure Dates:
Define semester and registration dates.

Generate Timetable:
Generate proposed schedule using available resources.

Check Conflicts:
Detect room, faculty and student conflicts.

Submit Timetable:
Send draft to HOD.

Publish Timetable:
Make approved timetable available.

Open Registration:
Activate configured registration window.

Extend Deadline:
Apply authorized extension.

Reschedule Class:
Update affected sessions and notify users.

================================================================
13. COURSE COORDINATOR COMPLETE NAVBAR
================================================================

CORE PORTAL

MY COORDINATED COURSES
- Course Overview.
- Course Syllabus.
- Course Outcomes.
- Teaching Plan.
- Section List.
- Assigned Faculty.
- Registered Students.

COURSE CONTENT
- Common Handouts.
- Course Materials.
- Lesson Plans.
- Laboratory Manuals.
- Assignment Templates.
- Question Bank.

ASSESSMENT
- Assessment Configuration.
- Assessment Weightage.
- Internal Examinations.
- Quiz Configuration.
- Practical Assessment.
- Marks Verification.
- Section Comparison.
- Course Result Analysis.

APPROVALS
- Assessment Proposals.
- Marks Corrections.
- Course Content Review.

Actions:

Configure Assessment:
Define permitted assessment structure.

Assign Assessment:
Make assessment available to assigned faculty.

Publish Material:
Release approved material to enrolled students.

Verify Marks:
Validate submitted faculty marks.

Return Marks:
Unlock correction for concerned faculty.

Forward Marks:
Send verified marks to HOD or examination authority.

Lock Assessment:
Prevent unauthorized changes.

================================================================
14. FACULTY ADVISOR COMPLETE NAVBAR
================================================================

CORE PORTAL

MY STUDENTS
- Assigned Students.
- Student Profile.
- Academic History.
- Attendance Summary.
- Previous Results.
- Backlogs.
- Credit Status.
- Discipline Restrictions.

SEMESTER AUTHORIZATION
- Academic Year Selection.
- Semester Selection.
- Offered Courses.
- Student Fee Verification.
- Academic Eligibility.
- Registration Authorization.
- Pending Authorization.
- Authorized Students.
- On-Hold Students.
- Rejected Authorization.
- Authorization History.

COURSE REGISTRATION
- Registration Progress.
- Student Course Selection.
- Pending Registration Approval.
- Approved Registrations.
- Returned Registrations.
- Add/Drop Requests.
- Betterment Registration.
- ReCourse Registration.
- Detain Registration.

STUDENT REQUESTS
- Attendance Correction Review.
- Condonation Recommendation.
- Academic Exceptions.
- Student Grievances.
- Counselling Referrals.

REPORTS
- Registration Completion.
- Student Performance.
- Attendance Shortage.
- Pending Fee Verification.

Mandatory component:

StudentAuthorizationPage.jsx

Display table columns:

- Student Photo.
- Roll Number.
- Student Name.
- Department.
- Programme.
- Batch.
- Semester.
- Section.
- Previous SGPA.
- CGPA.
- Backlogs.
- Required Fee.
- Paid Amount.
- Outstanding Amount.
- Approved Waiver.
- Financial Clearance.
- Faculty Verification Status.
- Academic Eligibility.
- Authorization Status.
- Registration Status.
- Actions.

Row action buttons:

VIEW PROFILE:
Open complete assigned student information.

VIEW FEES:
Open authorized read-only financial summary.

VERIFY FEE:
Check authoritative financial clearance.
Record faculty acknowledgement.

CHECK ELIGIBILITY:
Check programme, semester, prerequisites, academic standing and restrictions.

VIEW OFFERED COURSES:
Display published semester courses.

AUTHORIZE REGISTRATION:
Create semester-specific registration authorization when all required checks pass.

HOLD:
Temporarily prevent authorization.
Require reason.

REJECT:
Reject authorization with explanation.

REQUEST CORRECTION:
Notify student or responsible department.

REVOKE AUTHORIZATION:
Revoke unused authorization through an audited action.
For already registered students, start controlled registration review.

VIEW REGISTRATION:
Display selected subjects and credit totals.

APPROVE REGISTRATION:
Confirm submitted course enrollment after validation.

RETURN REGISTRATION:
Return course selection for correction.

DOWNLOAD REPORT:
Export assigned student authorization report.

SEND REMINDER:
Notify students with pending requirements.

BULK VERIFY:
Check financial and academic information for selected students.

BULK AUTHORIZE:
Authorize eligible students individually.

Faculty Advisor must not manually convert unpaid financial records into paid records.

================================================================
15. CLASS INCHARGE COMPLETE NAVBAR
================================================================

CORE PORTAL

MY SECTION
- Section Overview.
- Student List.
- Student Profiles.
- Section Timetable.
- Faculty Allocation.

ATTENDANCE
- Daily Attendance.
- Subject Attendance.
- Attendance Shortage.
- Attendance Reports.
- Absentee List.
- Pending Faculty Attendance.

ACADEMIC MONITORING
- Subject Registration.
- Internal Marks.
- Student Performance.
- Backlogs.
- Assignment Completion.

STUDENT SUPPORT
- Announcements.
- Counselling Referral.
- Discipline Reporting.
- Parent Communication.
- Student Requests.

Actions:

View Section:
Load assigned section.

Monitor Attendance:
Display class and subject metrics.

Notify Student:
Send authorized academic reminder.

Refer Counsellor:
Create counselling referral.

Report Incident:
Submit discipline report for review.

Publish Announcement:
Notify authorized section users.

Escalate:
Send unresolved issues to HOD.

================================================================
16. FACULTY COMPLETE NAVBAR
================================================================

CORE PORTAL

STUDENT INFORMATION
- End Exam Result.
- Fee Details By RollNo.
- Internal Exam Marks.
- Student Attendance Register.
- Student Attendance Register Download.
- Student Awards and Achievements.
- Student CGPA.
- Student Discipline Issues.
- Student Fee Verification.
- Student List.
- Student Profile.
- Student Timetable.

FACULTY AUTHORIZATION
Visible when Faculty Advisor or equivalent authorization permission is assigned.

- Assigned Students.
- Semester Fee Verification.
- Academic Eligibility.
- Registration Authorization.
- Course Registration Approval.
- Registration History.

ATTENDANCE REGISTER
- Today's Classes.
- Take Attendance.
- Saved Attendance.
- Submitted Attendance.
- Attendance History.
- Attendance Correction.
- Attendance Shortage.
- Download Register.

COURSES
- Manage Courses.
- Assigned Courses.
- Course Details.
- Teaching Plan.
- Handouts.
- Materials.
- LMS Uploads.
- Assignments.
- Quizzes.
- Student Submissions.
- Course Announcements.
- Session Feedback.

EXAM SECTION
- Internal Assessment.
- Marks Entry.
- Marks and CSV Upload.
- Marks Ledger.
- Practical Marks.
- Assignment Marks.
- Marks Correction.
- Exam Duties.
- Invigilation Schedule.
- Answer Script Evaluation.

TIME TABLES
- Today's Timetable.
- Weekly Timetable.
- Course Timetable.
- Substitute Classes.
- Extra Classes.

FACULTY SERVICES
- My Workload.
- Leave Application.
- Leave Status.
- Substitute Requests.
- Counselling Diary.

CAMPUS AND STUDENT SERVICES
- Library.
- Infrastructure Related.
- Ticketing Support.
- Nodue.
- Registrar Office.
- Clubs and Activities.
- CRT.
- Career Choice.
- Psychometric Tests.
- Feedback.

Faculty action buttons:

TAKE ATTENDANCE:
Open assigned class session and enrolled roster.

MARK ALL PRESENT:
Mark eligible listed students present before submission.

MARK ALL ABSENT:
Mark listed students absent before submission.

SAVE DRAFT:
Save attendance without final submission.

SUBMIT ATTENDANCE:
Finalize class attendance and calculate percentages.

REQUEST CORRECTION:
Create controlled correction request.

UPLOAD MATERIAL:
Upload file to assigned course.

CREATE ASSIGNMENT:
Configure instructions, marks, deadlines and allowed submissions.

PUBLISH ASSIGNMENT:
Make assignment visible to eligible enrolled students.

VIEW SUBMISSIONS:
Display submitted assignments.

EVALUATE:
Enter marks and feedback.

CREATE QUIZ:
Configure questions, time limits and marks.

RELEASE QUIZ:
Enable quiz during configured dates.

ENTER MARKS:
Load assigned course roster.

UPLOAD CSV:
Validate and import marks.

SUBMIT MARKS:
Forward marks for verification.

VIEW LEDGER:
View consolidated assigned course marks.

REQUEST MARKS CORRECTION:
Initiate correction workflow.

APPLY LEAVE:
Send leave application to HOD.

REQUEST SUBSTITUTE:
Request authorized substitute teaching allocation.

Faculty can access only authorized assigned classes, students and records.

================================================================
17. ADMISSION OFFICER COMPLETE NAVBAR
================================================================

CORE PORTAL

ADMISSIONS DESK
- Admission Dashboard.
- New Application.
- All Applications.
- Draft Applications.
- Submitted Applications.
- Pending Verification.
- Verified Applications.
- Rejected Applications.
- Waitlisted Applications.

DOCUMENT VERIFICATION
- Identity Documents.
- Academic Certificates.
- Entrance Examination Documents.
- Eligibility Documents.
- Missing Documents.
- Document Corrections.

SEAT MANAGEMENT
- Programme Availability.
- Seat Matrix.
- Seat Allocation.
- Seat Reservation.
- Waiting List.
- Vacancy Reports.

ADMISSION FINANCE
- Admission Fee.
- Payment Status.
- Fee Verification.
- Receipts.
- Financial Clearance.

ENROLLMENT
- Admission Confirmation.
- Generate Roll Number.
- Student Account Creation.
- Batch Allocation.
- Student Enrollment.
- Admission Cancellation.

STUDENT INFORMATION
- Authorized Student List.
- Admission Profile.
- Enrollment Details.

REPORTS

Buttons:

NEW APPLICATION:
Create applicant record.

VERIFY DOCUMENT:
Record individual document verification.

REQUEST DOCUMENT:
Notify applicant of missing documents.

VERIFY ELIGIBILITY:
Evaluate configured admission requirements.

ALLOCATE SEAT:
Reserve available seat transactionally.

GENERATE OFFER:
Create admission offer letter.

GENERATE FEE:
Create admission invoice.

CHECK PAYMENT:
Retrieve verified finance status.

CONFIRM ADMISSION:
Create official student enrollment after required approvals.

GENERATE ID:
Generate unique student identifier.

ACTIVATE ACCOUNT:
Assign student package and activate portal.

CANCEL ADMISSION:
Initiate authorized cancellation and financial reconciliation.

================================================================
18. FINANCE OFFICER COMPLETE NAVBAR
================================================================

CORE PORTAL

FEE CONFIGURATION
- Fee Heads.
- Programme Fee Structure.
- Semester Fee Structure.
- Academic Year Fees.
- Hostel Fee.
- Transport Fee.
- Examination Fee.
- Registration Fee.
- Certificate Fee.
- Fine Configuration.

FEE OPERATIONS
- Student Ledger.
- Generate Fee Demand.
- Bulk Fee Generation.
- Outstanding Fees.
- Paid Students.
- Partially Paid Students.
- Installments.
- Payment Verification.

PAYMENTS
- Online Transactions.
- Offline Transactions.
- Razorpay Verification.
- Failed Payments.
- Pending Transactions.
- Reconciliation.
- Receipts.

FINANCIAL APPROVALS
- Fee Waivers.
- Scholarships.
- Concessions.
- Installment Requests.
- Refund Requests.
- Financial Exceptions.
- Financial Clearance.
- Finance No Dues.

REPORTS
- Daily Collection.
- Monthly Collection.
- Department Collection.
- Semester Collection.
- Outstanding Report.
- Refund Report.
- Reconciliation Report.

Buttons:

CREATE FEE STRUCTURE:
Configure applicable fee charges.

ASSIGN FEE STRUCTURE:
Map fees to programme, batch and semester.

GENERATE DEMAND:
Create individual or bulk invoices.

VERIFY PAYMENT:
Validate payment through authoritative records.

APPROVE WAIVER:
Apply authorized financial adjustment.

APPROVE INSTALLMENT:
Create approved payment schedule.

APPROVE CLEARANCE:
Mark financial requirement satisfied according to policy.

APPROVE REFUND:
Initiate controlled refund process.

RECONCILE:
Match gateway transactions with financial ledger.

GENERATE RECEIPT:
Generate receipt for confirmed payment.

Financial clearance must automatically update faculty authorization screens and dependent eligibility checks.

================================================================
19. ACCOUNTANT COMPLETE NAVBAR
================================================================

CORE PORTAL

ACCOUNTS
- Student Fee Ledger.
- Invoice List.
- Payment Entries.
- Offline Payment Entry.
- Receipt Generation.
- Bank Reconciliation.
- Transaction History.

PENDING OPERATIONS
- Payment Verification.
- Payment Disputes.
- Refund Preparation.
- Waiver Processing.
- Pending Settlement.

REPORTS
- Daily Collection.
- Cashbook.
- Transaction Summary.
- Pending Fees.
- Receipt Register.

Actions:

Record Payment:
Create payment entry with supporting reference.

Submit Verification:
Forward payment to authorized finance reviewer where required.

Prepare Refund:
Create refund proposal.

Generate Receipt:
Issue receipt after confirmation.

Reconcile Transaction:
Match institutional transaction and invoice.

Accountant cannot approve their own sensitive financial adjustments.

================================================================
20. EXAM CONTROLLER COMPLETE NAVBAR
================================================================

CORE PORTAL

EXAMINATION SETUP
- Examination Types.
- Examination Cycles.
- Examination Regulations.
- Examination Calendar.
- Grading Configuration.
- Passing Criteria.

EXAM REGISTRATION
- Eligible Students.
- Registered Students.
- Pending Examination Fees.
- Backlog Registration.
- Betterment Registration.
- Supplementary Registration.

EXAM ELIGIBILITY
- Attendance Eligibility.
- Condonation Applications.
- Financial Eligibility.
- Discipline Restrictions.
- Library Dues.
- Blocked Students.
- Hall Ticket Eligibility.

EXAM SCHEDULING
- Examination Timetable.
- Examination Rooms.
- Seating Allocation.
- Invigilator Allocation.
- Examination Duties.

HALL TICKETS
- Generate Hall Tickets.
- Published Hall Tickets.
- Blocked Hall Tickets.
- Hall Ticket History.

EVALUATION
- Internal Marks.
- External Marks.
- Practical Marks.
- Answer Scripts.
- Marks Verification.
- Marks Ledger.
- Marks Corrections.

RESULTS
- Result Processing.
- Grade Calculation.
- SGPA Calculation.
- CGPA Calculation.
- Result Verification.
- Result Publication.
- Withheld Results.
- Revaluation.
- Backlog Reports.

Buttons:

CREATE EXAM:
Create examination cycle.

PUBLISH EXAM TIMETABLE:
Release approved examination schedule.

CHECK ELIGIBILITY:
Evaluate all mandatory conditions.

APPROVE CONDONATION:
Complete configured examination approval stage.

ALLOCATE SEATS:
Assign eligible students to rooms and seat numbers.

ASSIGN INVIGILATOR:
Allocate authorized examination duties.

GENERATE HALL TICKET:
Create authorized examination document.

PUBLISH HALL TICKETS:
Enable student download.

LOCK MARKS:
Prevent unauthorized changes.

PROCESS RESULTS:
Calculate marks, grades and credits.

APPROVE RESULTS:
Approve verified result batch.

PUBLISH RESULTS:
Release approved results and update CGPA.

REOPEN MARKS:
Initiate authorized correction window.

================================================================
21. EXAM COORDINATOR COMPLETE NAVBAR
================================================================

CORE PORTAL

EXAM OPERATIONS
- Assigned Examination Cycles.
- Registered Students.
- Subject Mapping.
- Examination Timetable.
- Hall Allocation.
- Seat Allocation.
- Invigilator List.
- Examination Attendance.

EVALUATION
- Answer Script Allocation.
- Faculty Evaluation Progress.
- Missing Marks.
- Marks Verification.
- Practical Examination.
- Malpractice Reports.

REPORTS
- Examination Attendance.
- Absent Students.
- Evaluation Progress.
- Pending Marks.

Actions:

Prepare Schedule.
Allocate Room.
Allocate Seat.
Assign Evaluator.
Record Exam Attendance.
Submit Malpractice Report.
Verify Marks.
Return Marks.
Forward Results.

Final result publication requires authorized Exam Controller permission.

================================================================
22. REGISTRAR COMPLETE NAVBAR
================================================================

CORE PORTAL

STUDENT RECORDS
- Student Master Records.
- Enrollment Verification.
- Academic Records.
- Student Transfers.
- Profile Correction.
- Enrollment Cancellation.
- Graduation Eligibility.

CERTIFICATE MANAGEMENT
- Transfer Certificate.
- Official Transcript.
- Migration Certificate.
- Bonafide Certificate.
- Provisional Certificate.
- Degree Certificate.
- Duplicate Certificate.
- Certificate Verification.
- Issued Documents.

CLEARANCE
- No Dues Applications.
- Department Clearance Status.
- Pending Clearance.
- Final Clearance.

COMMUNICATION
- Circulars.
- Create Circular.
- Published Circulars.
- Department Announcements.
- Student Notifications.

GRADUATION
- Eligible Students.
- Pending Requirements.
- Degree Approval.
- Convocation.
- Alumni Transition.

Buttons:

VERIFY RECORD:
Validate academic and identity information.

CHECK CLEARANCE:
Retrieve current no-dues status.

APPROVE APPLICATION:
Authorize processing.

GENERATE CERTIFICATE:
Generate document using approved information.

SIGN / AUTHORIZE:
Complete authorized document approval.

ISSUE CERTIFICATE:
Enable official download.

REISSUE:
Create versioned replacement.

PUBLISH CIRCULAR:
Send circular to selected authorized audience.

APPROVE GRADUATION:
Complete graduation workflow after all applicable conditions.

================================================================
23. LIBRARIAN COMPLETE NAVBAR
================================================================

CORE PORTAL

LIBRARY INVENTORY
- Titles List.
- Add Book.
- Authors.
- Publishers.
- Categories.
- Book Copies.
- Accession Numbers.
- Rack Locations.

MEMBERS
- Student Members.
- Faculty Members.
- Membership Status.

CIRCULATION
- Issue Book.
- Return Book.
- Renew Book.
- Reservations.
- Active Borrowings.
- Overdue Books.
- Lost Books.
- Damaged Books.

FINES
- Fine Configuration.
- Pending Fines.
- Paid Fines.
- Fine History.
- Library No Dues.

REPORTS
- Inventory Report.
- Borrowing Report.
- Overdue Report.
- Fine Report.

Buttons:

ADD BOOK:
Create title and inventory records.

ISSUE:
Validate membership and availability.
Create borrowing record.

RETURN:
Update book copy availability.
Calculate applicable fine.

RENEW:
Extend borrowing period according to policy.

GENERATE FINE:
Create central financial charge.

VERIFY PAYMENT:
Check financial settlement.

APPROVE CLEARANCE:
Complete library clearance after all obligations are resolved.

================================================================
24. WARDEN COMPLETE NAVBAR
================================================================

CORE PORTAL

STUDENT INFORMATION
- Assigned Hostel Residents.
- Student Profile.
- Authorized Attendance Summary.
- Emergency Contact.

HOSTEL MANAGEMENT
- Hostel Overview.
- Hostel Enrollment Requests.
- Room Registration.
- Room Allocation.
- Bed Allocation.
- Room Change.
- Student Check-In.
- Resident List.
- Hostel Occupancy.
- Room Availability.
- Student Checkout.

OUT PASS
- Pending Requests.
- Approved Requests.
- Rejected Requests.
- Students Outside.
- Overdue Returns.
- Gate Entry History.

POWER MANAGEMENT
- Meter Details.
- Meter Readings.
- Electricity Consumption.
- Electricity Charges.
- Payment Status.

HOSTEL SERVICES
- Complaints.
- Maintenance.
- Hostel Discipline.
- Hostel No Dues.
- Hostel Reports.

AUTHORIZED CAMPUS SERVICES
- Infrastructure.
- Ticketing.
- Registrar Circulars.
- Feedback.

Buttons:

APPROVE ENROLLMENT:
Enable room selection.

REJECT ENROLLMENT:
Return decision with reason.

WAITLIST:
Place eligible applicant in queue.

ALLOCATE ROOM:
Reserve suitable room.

ALLOCATE BED:
Assign available bed.

CONFIRM ALLOCATION:
Finalize allocation after applicable financial clearance.

CHECK IN:
Activate resident status.

APPROVE OUT PASS:
Generate authorized time-bound pass.

REJECT OUT PASS:
Record reason.

RECORD READING:
Calculate electricity consumption.

GENERATE CHARGES:
Create applicable hostel invoice.

APPROVE CHECKOUT:
Confirm room inspection and settlement.

APPROVE HOSTEL CLEARANCE:
Update central no-dues workflow.

================================================================
25. HOSTEL MANAGER COMPLETE NAVBAR
================================================================

CORE PORTAL

HOSTEL CONFIGURATION
- Hostel Buildings.
- Blocks.
- Floors.
- Rooms.
- Bed Inventory.
- Room Categories.
- Facilities.
- Meter Configuration.
- Warden Assignment.

OPERATIONS
- Occupancy.
- Room Allocation.
- Vacancy.
- Maintenance.
- Inspection.
- Damage Assessment.
- Checkout.

FINANCIAL SUMMARY
- Hostel Charges.
- Electricity Charges.
- Pending Payments.

REPORTS

Actions:

Create Block.
Create Room.
Add Bed.
Assign Warden.
Configure Capacity.
Mark Room Unavailable.
Schedule Maintenance.
Record Damage.
Complete Inspection.
Release Available Room.

Prevent room allocation when marked unavailable or already occupied.

================================================================
26. TRANSPORT MANAGER COMPLETE NAVBAR
================================================================

CORE PORTAL

TRANSPORT CONFIGURATION
- Vehicles.
- Drivers.
- Routes.
- Bus Stops.
- Pickup Points.
- Timings.
- Seat Capacity.
- Transport Fee.

REGISTRATION
- Student Requests.
- Route Selection.
- Seat Allocation.
- Waiting List.
- Route Changes.
- Cancellation.

OPERATIONS
- Bus Passes.
- Passenger List.
- Vehicle Availability.
- Maintenance.
- Transport No Dues.

REPORTS

Actions:

Create Route.
Add Stop.
Assign Vehicle.
Assign Driver.
Configure Seat Capacity.
Approve Registration.
Reserve Seat.
Generate Invoice.
Confirm Allocation.
Generate Bus Pass.
Approve Route Change.
Cancel Registration.
Release Seat.
Approve Transport Clearance.

================================================================
27. PLACEMENT OFFICER COMPLETE NAVBAR
================================================================

CORE PORTAL

STUDENT CAREER
- Student Profiles.
- Career Choice.
- Academic Eligibility.
- Resume Management.
- Training Status.

COMPANY MANAGEMENT
- Companies.
- Recruiters.
- Job Roles.
- Internship Opportunities.
- Eligibility Criteria.

PLACEMENT DRIVES
- Create Drive.
- Published Drives.
- Eligible Students.
- Applications.
- Shortlisted Students.
- Assessment Rounds.
- Interview Schedule.
- Selected Students.
- Offer Letters.
- Joining Status.

TRAINING
- CRT Courses.
- CRT Attendance.
- Training Performance.

REPORTS
- Placement Statistics.
- Department Placement.
- Salary Reports.
- Internship Reports.

Buttons:

Create Company.
Create Drive.
Configure Eligibility.
Publish Opportunity.
Generate Eligible List.
Approve Application.
Shortlist Student.
Schedule Interview.
Update Round Result.
Upload Offer Letter.
Confirm Placement.

Publishing a drive makes it visible only to the applicable authorized audience.

================================================================
28. CRT TRAINER COMPLETE NAVBAR
================================================================

CORE PORTAL

CRT MANAGEMENT
- Assigned Courses.
- Training Batches.
- Enrolled Students.
- Training Timetable.
- Training Materials.
- Training Attendance.
- Practice Assessments.
- Mock Interviews.
- Performance Reports.

Actions:

Create Training Session.
Upload Material.
Take Attendance.
Create Assessment.
Evaluate Submission.
Update Performance.
Provide Feedback.
Recommend Additional Training.
Mark Training Completed.

Update career preparation records after verified completion.

================================================================
29. COUNSELLOR COMPLETE NAVBAR
================================================================

CORE PORTAL

COUNSELLING
- Assigned Students.
- Appointment Requests.
- Scheduled Sessions.
- Counselling Diary.
- Academic Referrals.
- Follow-Up Schedule.
- Shared Recommendations.
- Restricted Notes.

REPORTS
- Session Completion.
- Follow-Up Status.

Actions:

Accept Appointment.
Schedule Session.
Reschedule Appointment.
Record Session.
Create Action Plan.
Share Recommendation.
Schedule Follow-Up.
Complete Session.
Refer to Authorized Support.

Confidential counselling notes must remain separately protected.

================================================================
30. CLUB COORDINATOR COMPLETE NAVBAR
================================================================

CORE PORTAL

CLUB MANAGEMENT
- Club Profile.
- Membership Requests.
- Active Members.
- Club Events.
- Event Registration.
- Event Attendance.
- Participation Certificates.
- SIL Points.
- Projects.
- Workshops.
- Training Activities.

Actions:

Create Club.
Open Membership.
Approve Member.
Reject Membership.
Create Event.
Publish Event.
Approve Participation.
Mark Attendance.
Verify Participation.
Award Authorized Points.
Generate Certificate.

Prevent duplicate points for the same verified activity.

================================================================
31. HR MANAGER COMPLETE NAVBAR
================================================================

CORE PORTAL

EMPLOYEE MANAGEMENT
- Employee List.
- Recruitment.
- Employee Onboarding.
- Faculty Profiles.
- Staff Profiles.
- Qualifications.
- Department Assignment.
- Designations.
- Employment Documents.

LEAVE MANAGEMENT
- Leave Types.
- Leave Balances.
- Leave Applications.
- Approved Leave.
- Attendance Records.

EMPLOYEE OPERATIONS
- Workload Summary.
- Performance Review.
- Employee Transfers.
- Exit Clearance.
- Payroll Integration where configured.

Actions:

Create Employee.
Verify Documents.
Generate Employee ID.
Assign Department.
Assign Designation.
Activate Employee.
Update Leave Balance.
Process Approved Leave.
Transfer Employee.
Initiate Exit.
Complete Employee Clearance.

Account activation must follow authorized user-management policies.

================================================================
32. INFRASTRUCTURE MANAGER COMPLETE NAVBAR
================================================================

CORE PORTAL

INFRASTRUCTURE
- Buildings.
- Classrooms.
- Laboratories.
- Equipment Inventory.
- Software List.
- Software Licenses.
- Room Availability.
- Maintenance Schedule.

SERVICE REQUESTS
- Complaints.
- Assigned Tickets.
- Repair Requests.
- Maintenance History.
- Laboratory Clearance.

Actions:

Add Resource.
Assign Equipment.
Mark Unavailable.
Schedule Maintenance.
Assign Technician.
Resolve Complaint.
Update Inventory.
Approve Equipment Return.
Approve Laboratory Clearance.

Room availability changes must synchronize with timetable conflict detection.

================================================================
33. SUPPORT AGENT COMPLETE NAVBAR
================================================================

CORE PORTAL

TICKETING SUPPORT
- New Tickets.
- Assigned Tickets.
- Open Tickets.
- In Progress.
- Waiting for User.
- Escalated Tickets.
- Resolved Tickets.
- Closed Tickets.
- Reopened Tickets.

KNOWLEDGE BASE
- FAQs.
- Resolution Articles.

Actions:

Accept Ticket.
Assign Ticket.
Reassign Ticket.
Request Information.
Reply to User.
Add Internal Note.
Escalate Ticket.
Resolve Ticket.
Close Ticket.
Reopen Ticket.

Support agents must receive only the information necessary to resolve assigned issues.

================================================================
34. SECURITY OFFICER COMPLETE NAVBAR
================================================================

CORE PORTAL

GATE MANAGEMENT
- Approved Out Passes.
- Verify Gate Pass.
- Student Exit.
- Student Entry.
- Active Passes.
- Expired Passes.
- Overdue Returns.
- Visitor Management.
- Gate History.

Actions:

Verify Pass.
Check Validity.
Record Exit.
Record Entry.
Reject Invalid Pass.
Report Incident.
Notify Warden.

Security officers can verify approved passes but cannot approve their own hostel out passes or modify academic records.

================================================================
35. STUDENT COMPLETE NAVBAR
================================================================

Preserve the existing KL ERP-style student navigation.

CORE PORTAL

HOME
- Welcome Overview.
- Quick Actions.
- Today's Activities.
- Important Announcements.

DASHBOARD
- Current Academic Year.
- Current Semester.
- Registered Courses.
- Registration Eligibility.
- Faculty Authorization.
- Fee Clearance.
- Attendance.
- CGPA.
- Upcoming Classes.
- Upcoming Examinations.
- Pending Assignments.
- Pending Applications.
- Hostel Information.
- Library Dues.
- Recent Circulars.

ERP WORKFLOWS
- My Applications.
- Draft Applications.
- Pending Applications.
- Returned Applications.
- Approved Applications.
- Rejected Applications.
- Completed Applications.
- Application Timeline.

PROFILE
- View Your Profile.
- Personal Details.
- Academic Details.
- Guardian Details.
- Documents.
- Contact Information.
- Profile Correction.
- Live Date and Day Operations.

ACADEMIC REGISTRATION
- Registration Eligibility.
- Faculty Authorization Status.
- Fee Verification Status.
- Offered Courses.
- Regular Course Registration.
- Betterment Course Registration.
- Fail/ReCourse Registration.
- Detain Course Registration.
- Certificate Course Registration.
- Add/Drop Courses.
- Registered Courses.
- Registration History.
- Download Registration Slip.

ATTENDANCE REGISTER
- Overall Attendance.
- Subject-Wise Attendance.
- Date-Wise Attendance.
- Attendance Calendar.
- Attendance Shortage.
- Attendance Calculator.
- Attendance Correction.
- Medical Leave Request.
- On-Duty Request.
- Condonation Application.
- Download Attendance Register.

COURSES
- My Courses.
- Courses and Subjects.
- Syllabus.
- Handouts.
- Materials.
- Assignments.
- Assignment Submissions.
- Internals.
- Quizzes.
- Course Announcements.
- Session Feedback.

EXAM SECTION
- Examination Registration.
- Examination Timetable.
- Examination Fee.
- Examination Eligibility.
- End Exam Result.
- Exam Seating Room.
- In Sem Answer Scripts.
- Take an Exam.
- Internal Exam Marks.
- Supplementary Examination.
- Revaluation.
- Betterment Examination.
- Backlog Status.

HALLTICKET
- Eligibility Checklist.
- Attendance Compliance.
- Financial Compliance.
- Library Compliance.
- Condonation Status.
- Seating Information.
- Download Hallticket.

MY CGPA
- Semester Results.
- SGPA.
- CGPA.
- Earned Credits.
- Grade History.
- Backlogs.
- Download Grade Sheet.

TIME TABLES
- Today's Timetable.
- Weekly Timetable.
- Examination Timetable.
- CRT Timetable.
- Rescheduled Classes.
- Academic Calendar.

QUIZZES
- Available Quizzes.
- Upcoming Quizzes.
- Attempted Quizzes.
- Quiz Results.

FEE PAYMENTS
- My Payments.
- My SEM Fee Structure.
- Fee Ledger.
- Outstanding Fees.
- Verify Fee Payment Status Online.
- PAY - HOSTEL.
- PAY - TUITION FEE.
- PAY - END SEM EXAM FEE.
- PAY - EXAM SECTION - CERTIFICATES.
- PAY - RE REGISTRATION FEE.
- PAY - DUES.
- Installment Request.
- Fee Waiver Request.
- Refund Request.
- Payment Receipts.
- Payment History.

HOSTEL MANAGEMENT
- Request Hostel Enrollment.
- Room Registration.
- Power Meter Details.
- Apply Out Pass.
- My Hostel Room Info.
- Room Change Request.
- Hostel Payment.
- Hostel Complaint.
- Checkout Request.
- Hostel Clearance.

LIBRARY
- Titles List.
- My Book Borrowings.
- My Dues History.
- Book Renewal.
- Book Reservation.
- Pay Library Fine.
- Library Clearance.

MY TRANSPORTATION
- Student Bus Registration.
- Student Bus Seat Info.
- Route Details.
- Pickup Point.
- Bus Pass.
- Route Change Request.
- Transport Cancellation.

INFRASTRUCTURE RELATED
- Infra Software List.
- Submit Feedback.
- Maintenance Request.

TICKETING SUPPORT
- Raise Ticket.
- My Tickets.
- Open Tickets.
- Resolved Tickets.
- Ticket History.

NODUE
- My Dues/Fines.
- Apply for No Dues.
- Department Clearance.
- Application Status.
- Download Clearance.

REGISTRAR OFFICE
- Transfer Certificate.
- Official Transcript.
- Migration Certificate.
- Bonafide Certificate.
- Provisional Certificate.
- Degree Certificate.
- Duplicate Certificate.
- Profile Correction.
- Certificate Application History.
- My Circulars List.

COUNSELLING DIARY
- My Counsellor.
- Request Appointment.
- Scheduled Sessions.
- Shared Recommendations.
- Follow-Up.

CLUBS/ACTIVITIES
- Register to Club.
- My Clubs.
- Club Events.
- Event Registration.
- My SIL Points.
- Projects/Consultations.
- Fellowships/Internships.
- Trainings List.
- Awards and Achievements.

CRT
- CRT Courses.
- CRT Registration.
- Attendance.
- Timetable.
- Training Materials.
- Assessments.
- Training Performance.

CAREER CHOICE
- Career Preferences.
- Placement Registration.
- Higher Education.
- Government Examination.
- Entrepreneurship.
- Research.
- Resume Management.
- Job Opportunities.
- Placement Applications.
- Interview Schedule.
- Offer Letters.

PSYCHOMETRIC TESTS
- Test 16PF.
- Reasoning Test.
- Quantitative Aptitude.
- Verbal Aptitude.
- MPQ.
- Authorized Results.

FEEDBACK
- Faculty Feedback.
- Course Feedback.
- Session Feedback.
- Hostel Feedback.
- Infrastructure Feedback.
- University Feedback.
- PhD Exit Survey Feedback.

GRADUATION
- Graduation Eligibility.
- Credit Completion.
- Pending Requirements.
- No Dues.
- Certificate Status.
- Convocation Registration.
- Alumni Registration.

================================================================
36. STUDENT BUTTON ACTIONS AND UNLOCK CONDITIONS
================================================================

PROFILE

EDIT PROFILE:
Allow permitted personal fields.

REQUEST CORRECTION:
Send official data correction to Registrar.

UPLOAD DOCUMENT:
Store supporting document for verification.

ACADEMIC REGISTRATION

CHECK ELIGIBILITY:
Retrieve current academic, financial and authorization conditions.

VIEW OFFERED COURSES:
Show applicable published courses.

REGISTER NOW:
Open course selection only after all registration conditions pass.

ADD COURSE:
Validate capacity, credits, prerequisites and availability.

REMOVE COURSE:
Remove permitted draft selection.

SAVE DRAFT:
Save course selection.

PREVIEW:
Show selected courses, faculty, credits and timetable.

SUBMIT REGISTRATION:
Create approval request or confirm enrollment according to policy.

DOWNLOAD SLIP:
Available after confirmed registration.

REQUEST ADD/DROP:
Initiate authorized change workflow.

ATTENDANCE

VIEW DETAILS:
Display session-level attendance.

CALCULATE REQUIRED CLASSES:
Calculate attendance required based on configured policy.

REQUEST CORRECTION:
Submit disputed class record.

APPLY MEDICAL LEAVE:
Upload documents and create review request.

APPLY ON DUTY:
Submit authorized activity details.

APPLY CONDONATION:
Enable only for applicable attendance range and open window.

COURSES

OPEN COURSE:
Available after confirmed course enrollment.

DOWNLOAD MATERIAL:
Available after faculty publication.

SUBMIT ASSIGNMENT:
Available during submission window.

RESUBMIT:
Available when permitted by faculty and deadline.

START QUIZ:
Available after quiz publication and within attempt window.

VIEW MARKS:
Available after authorized release.

EXAMINATION

REGISTER EXAM:
Available when applicable exam registration opens.

PAY EXAM FEE:
Open correct examination invoice.

CHECK ELIGIBILITY:
Display live examination requirements.

DOWNLOAD HALLTICKET:
Available after all checks and publication.

VIEW SEATING:
Available after examination seating publication.

TAKE EXAM:
Available during authorized online examination window.

VIEW RESULT:
Available after result publication.

APPLY REVALUATION:
Available during configured application dates for eligible subjects.

FEES

PAY NOW:
Start checkout for exact invoice.

VERIFY ONLINE STATUS:
Verify backend payment status.

DOWNLOAD RECEIPT:
Available after payment confirmation.

APPLY WAIVER:
Create financial approval request.

REQUEST INSTALLMENT:
Create installment request.

REQUEST REFUND:
Submit eligible refund application.

HOSTEL

APPLY HOSTEL:
Available for eligible enrolled students.

SELECT ROOM:
Available after hostel enrollment approval.

BOOK ROOM:
Reserve eligible available inventory.

PAY HOSTEL FEE:
Open generated hostel invoice.

VIEW ROOM:
Available after room allocation.

APPLY OUT PASS:
Available to active hostel residents.

DOWNLOAD PASS:
Available after warden approval.

REQUEST CHECKOUT:
Initiate hostel settlement.

LIBRARY

SEARCH BOOK:
Display available titles.

REQUEST BOOK:
Create reservation where permitted.

RENEW BOOK:
Check renewal policy.

PAY FINE:
Open specific library invoice.

TRANSPORT

APPLY BUS:
Submit transportation application.

SELECT ROUTE:
Load available routes.

SELECT SEAT:
Reserve available seat where permitted.

DOWNLOAD BUS PASS:
Available after confirmed transport allocation.

NODUE

CHECK DUES:
Load department-wise obligations.

APPLY NO DUES:
Create clearance workflow.

RESOLVE:
Navigate to responsible outstanding requirement.

DOWNLOAD CLEARANCE:
Available after all applicable departments clear.

REGISTRAR

APPLY CERTIFICATE:
Validate certificate-specific prerequisites.

UPLOAD SUPPORTING DOCUMENT:
Attach required document.

PAY CERTIFICATE FEE:
Open related invoice.

TRACK APPLICATION:
Show current authority and approval history.

DOWNLOAD CERTIFICATE:
Available after official issuance.

Every blocked button must show a meaningful reason and direct resolution action whenever possible.

================================================================
37. PARENT COMPLETE NAVBAR
================================================================

CORE PORTAL

AUTHORIZED STUDENT INFORMATION
- Linked Student Profile.
- Academic Summary.
- Attendance Summary.
- Published Results.
- Academic Calendar.
- Timetable.
- Authorized Fee Summary.
- Payment Receipts.
- Notices.
- Parent Communication.
- Authorized Appointments.

Buttons:

Select Linked Student.
View Academic Summary.
View Attendance.
View Published Results.
View Fee Summary.
Pay Authorized Invoice.
Download Authorized Receipt.
Request Appointment.
View Circular.

Parent access must depend on verified relationship, applicable consent and institutional policy.

Restrict confidential counselling information, private student applications and unrelated personal records.

================================================================
38. ALUMNI COMPLETE NAVBAR
================================================================

CORE PORTAL

ALUMNI PROFILE
- Personal Details.
- Academic History.
- Graduation Details.
- Employment Details.

DOCUMENTS
- Degree Certificate.
- Transcript.
- Document Verification.
- Duplicate Certificate Request.

ALUMNI SERVICES
- Alumni Events.
- Alumni Directory with authorized visibility.
- Mentorship.
- Career Opportunities.
- Networking.
- Feedback.
- Support.

Actions:

Update Employment.
Request Document.
Download Authorized Certificate.
Register Event.
Volunteer as Mentor.
Submit Feedback.
Raise Ticket.

After graduation, transition eligible student services to authorized alumni services while preserving historical academic records.

================================================================
39. CRITICAL SEMESTER WORKFLOW
================================================================

Implement the following exact interconnected workflow.

Example:

Academic Year: 2026-2027
Semester Type: Even
Programme: B.Tech
Department: CSE
Batch: 2024-2028
Semester: 6
Section: CSE-06

STEP 1 — ADMIN

Admin opens:

Administration
→ Academic Year
→ Create Academic Year.

Admin enters academic year details.

Admin creates semester.

Admin configures:

- Start date.
- End date.
- Registration opening date.
- Registration closing date.
- Academic calendar.
- Examination dates.
- Applicable departments.
- Applicable batches.

Admin clicks ACTIVATE SEMESTER.

Result:

Semester configuration becomes available to academic authorities.

STEP 2 — HOD

HOD opens:

Academic Management
→ Semester Course Offerings.

Select academic year, semester, regulation and batch.

Select applicable subjects.

Configure:

- Compulsory subjects.
- Electives.
- Laboratories.
- Credits.
- Seat capacity.
- Prerequisites.
- Course coordinators.
- Faculty.
- Sections.

Click SUBMIT FOR APPROVAL.

STEP 3 — ACADEMIC AUTHORITY

Review course offerings.

Approve or return for correction.

After approval, click PUBLISH OFFERINGS.

Result:

Published subjects become visible in eligible course lists.

STEP 4 — FINANCE OFFICER

Open Fee Structure.

Select academic year, semester, programme and batch.

Click GENERATE SEMESTER DEMAND.

Result:

Individual financial invoices are created.

Student fee component displays outstanding demand.

Faculty advisor screen displays financial requirement.

STEP 5 — STUDENT

Open Fee Payments.

Select Tuition Fee.

Click PAY NOW.

Complete payment.

Backend verifies transaction.

Receipt generated.

Financial status updated.

STEP 6 — FACULTY ADVISOR

Open:

Faculty Authorization
→ Student Fee Verification.

Select academic year and semester.

Find assigned student.

Click VERIFY FEE.

System checks confirmed financial clearance.

Click CHECK ACADEMIC ELIGIBILITY.

System checks previous academic standing and registration requirements.

Click AUTHORIZE REGISTRATION.

Result:

Create semester-specific student authorization.

Recalculate student registration access.

STEP 7 — STUDENT PORTAL UNLOCK

Student registration becomes available only when:

- Active account.
- Applicable academic enrollment.
- Published course offerings.
- Open registration window.
- Financial clearance.
- Faculty authorization.
- Academic eligibility.
- No blocking academic restriction.

Display registration readiness checklist.

STEP 8 — STUDENT COURSE REGISTRATION

Student selects:

- Compulsory subjects.
- Professional electives.
- Open electives.
- Applicable laboratories.
- Additional permitted courses.

System checks credits, prerequisites, capacity and clashes.

Student clicks SUBMIT REGISTRATION.

STEP 9 — FACULTY REGISTRATION REVIEW

Faculty advisor receives pending request.

Faculty reviews subject selection.

Click APPROVE REGISTRATION or RETURN FOR CORRECTION.

After required approval:

- Create confirmed enrollment.
- Update student timetable.
- Update faculty roster.
- Update course list.
- Enable LMS.
- Enable assignments.
- Enable attendance.
- Map examination subjects.
- Generate registration acknowledgement.

STEP 10 — TIMETABLE

Academic Coordinator prepares timetable.

HOD approves.

Academic Coordinator publishes.

Student timetable displays registered course sessions.

Faculty timetable displays assigned teaching sessions.

STEP 11 — TEACHING AND ATTENDANCE

Faculty opens scheduled class.

Faculty takes attendance.

Student attendance updates.

Faculty publishes materials.

Student accesses course content.

Faculty creates assignments and quizzes.

Student completes assessments.

Faculty evaluates submissions.

STEP 12 — INTERNAL EXAMINATION

Course Coordinator configures internal assessments.

Faculty enters marks.

Course Coordinator verifies.

HOD approves where required.

Authorized marks are released.

Student views internal marks.

STEP 13 — END SEMESTER EXAMINATION

Exam Controller creates examination cycle.

Examination charges generated.

Student pays examination fee.

System checks:

- Registration.
- Attendance.
- Examination fee.
- Financial restrictions.
- Library obligations.
- Discipline restrictions.
- Condonation approval.
- Exam scheduling.
- Seating allocation.

Eligible student receives hall ticket after publication.

STEP 14 — RESULTS

Faculty submits marks.

Exam Coordinator verifies.

Exam Controller approves.

Results published.

SGPA and CGPA calculated.

Backlogs updated.

Student academic standing updated.

STEP 15 — SEMESTER PROGRESSION

System evaluates promotion rules.

Eligible students move to next semester through configured approval.

Failed subjects appear in repeat registration.

Detained subjects appear in detention registration.

Graduating students enter graduation eligibility workflow.

Apply this same degree of detailed connectivity to every other ERP module.

================================================================
40. COMPLETE FEATURE UNLOCK MATRIX
================================================================

Implement the following feature dependencies.

STUDENT ACCOUNT
Prerequisite:
Admission confirmed.
Authority:
Admission Officer and Registrar as configured.
Unlock:
Student login and authorized initial services.

SEMESTER FEE PAYMENT
Prerequisite:
Semester invoice generated.
Authority:
Finance Officer.
Unlock:
Payment checkout.

COURSE OFFERING VISIBILITY
Prerequisite:
Course offerings approved and published.
Authority:
HOD and Academic Authority.
Unlock:
Applicable offered course list.

REGISTRATION AUTHORIZATION
Prerequisite:
Financial clearance and academic eligibility.
Authority:
Faculty Advisor.
Unlock:
Semester-specific authorization.

REGULAR COURSE REGISTRATION
Prerequisite:
All eligibility checks and open registration window.
Authority:
Academic Coordinator and Faculty Advisor.
Unlock:
Course selection and submission.

MY COURSES
Prerequisite:
Confirmed course registration.
Authority:
Registration workflow.
Unlock:
Registered course list.

STUDENT TIMETABLE
Prerequisite:
Confirmed enrollment and published timetable.
Authority:
Academic Coordinator.
Unlock:
Applicable class sessions.

FACULTY ATTENDANCE
Prerequisite:
Faculty allocation and valid class session.
Authority:
HOD and Scheduling Service.
Unlock:
Attendance submission.

LMS MATERIALS
Prerequisite:
Course enrollment and published content.
Authority:
Assigned Faculty.
Unlock:
Course materials.

ASSIGNMENT SUBMISSION
Prerequisite:
Enrollment, publication and valid submission window.
Authority:
Assigned Faculty.
Unlock:
Assignment upload.

QUIZ ATTEMPT
Prerequisite:
Quiz publication and attempt eligibility.
Authority:
Assigned Faculty.
Unlock:
Quiz attempt.

INTERNAL MARKS
Prerequisite:
Marks released.
Authority:
Authorized Academic Authority.
Unlock:
Student marks viewing.

CONDONATION
Prerequisite:
Attendance within configured condonation range.
Authority:
Configured Academic Authority.
Unlock:
Condonation application.

HALLTICKET
Prerequisite:
All examination eligibility conditions satisfied.
Authority:
Exam Controller.
Unlock:
Hallticket download after publication.

RESULTS
Prerequisite:
Marks verification and official publication.
Authority:
Exam Controller.
Unlock:
Student results and CGPA.

REVALUATION
Prerequisite:
Published eligible result and open application period.
Authority:
Exam Controller.
Unlock:
Revaluation application.

HOSTEL ROOM REGISTRATION
Prerequisite:
Hostel enrollment approved.
Authority:
Warden.
Unlock:
Eligible room selection.

HOSTEL ROOM INFORMATION
Prerequisite:
Confirmed room allocation.
Authority:
Warden.
Unlock:
Assigned room information.

OUT PASS
Prerequisite:
Active hostel residence.
Authority:
Warden.
Unlock:
Out-pass application.

GATE EXIT
Prerequisite:
Valid approved pass.
Authority:
Warden and Security Verification.
Unlock:
Authorized gate departure.

LIBRARY BORROWING
Prerequisite:
Active membership and borrowing eligibility.
Authority:
Librarian.
Unlock:
Authorized book issue.

TRANSPORT PASS
Prerequisite:
Confirmed route, seat and required payment.
Authority:
Transport Manager.
Unlock:
Bus pass.

NO DUES CERTIFICATE
Prerequisite:
All applicable clearance departments approved.
Authority:
Clearance Workflow.
Unlock:
Clearance download.

TRANSFER CERTIFICATE
Prerequisite:
CLEARED no-dues status and applicable requirements.
Authority:
Registrar.
Unlock:
Certificate submission and subsequent issuance.

OFFICIAL TRANSCRIPT
Prerequisite:
CLEARED no-dues status and verified academic history.
Authority:
Registrar.
Unlock:
Transcript processing.

MIGRATION CERTIFICATE
Prerequisite:
CLEARED no-dues status and applicable requirements.
Authority:
Registrar.
Unlock:
Migration processing.

PLACEMENT APPLICATION
Prerequisite:
Published opportunity and applicable eligibility.
Authority:
Placement Officer.
Unlock:
Job application.

GRADUATION
Prerequisite:
Academic completion and configured final clearances.
Authority:
Academic Department and Registrar.
Unlock:
Degree processing.

ALUMNI ACCESS
Prerequisite:
Approved graduation transition.
Authority:
Registrar and Access Management.
Unlock:
Alumni services.

Implement all these dependencies as backend-enforced configurable business rules.

================================================================
41. CENTRAL FINANCE WORKFLOW
================================================================

Preserve existing:

FeePaymentsPage.jsx

Tabs:

ledger
structure
quickpay
receipts
waivers

Support existing navigation:

/portal/finance/fees?tab=quickpay&head=HOSTEL

/portal/finance/fees?tab=quickpay&head=DUES

/portal/finance/fees?tab=receipts&verify=1

Connect payments to exact invoice IDs.

Workflow:

Originating module creates charge
→ Central ledger creates invoice
→ User selects invoice
→ Backend creates payment order
→ Razorpay checkout
→ Backend payment verification
→ Payment reconciliation
→ Payment allocation
→ Update invoice balance
→ Generate receipt
→ Notify originating module
→ Recalculate dependent eligibility.

Handle:

- Pending payment.
- Failed payment.
- Successful payment.
- Partial payment.
- Overpayment.
- Duplicate callback.
- Approved waiver.
- Installment.
- Refund.
- Payment dispute.
- Reconciliation failure.

Never automatically settle an unrelated invoice.

Never rely exclusively on frontend payment success.

================================================================
42. ATTENDANCE AND CONDONATION WORKFLOW
================================================================

Use the existing documented attendance thresholds as configurable defaults:

75 percent and above:
Attendance eligible.

65 percent to below 75 percent:
W3 condonation application eligible.

Below 65 percent:
Attendance ineligible under default configuration.

Workflow:

Published timetable
→ Generated class session
→ Faculty takes attendance
→ Attendance saved
→ Student percentage recalculated
→ Attendance shortage updated
→ Examination eligibility recalculated.

Correction:

Student submits correction
→ Faculty reviews
→ HOD approves if required
→ Original record preserved
→ Corrected record applied
→ Eligibility recalculated.

Condonation:

Student applies
→ Uploads supporting documents
→ Faculty verifies
→ HOD reviews
→ Examination authority approves if required
→ Applicable charges settled
→ Condonation approved
→ Exam eligibility recalculated.

Condonation must not overwrite original attendance percentages.

================================================================
43. HOSTEL, LIBRARY AND NO DUES CONNECTIONS
================================================================

HOSTEL

Enrollment application
→ Warden approval
→ Room selection
→ Bed reservation
→ Invoice
→ Payment
→ Confirm allocation
→ Check-in
→ Activate residence services
→ Electricity billing
→ Checkout application
→ Inspection
→ Settlement
→ Hostel clearance.

LIBRARY

Membership activation
→ Book issue
→ Due date
→ Return or renewal
→ Fine assessment
→ Financial settlement
→ Library clearance.

TRANSPORT

Registration
→ Route selection
→ Seat reservation
→ Financial settlement
→ Bus pass
→ Cancellation or completion
→ Transport clearance.

NO DUES

Student application
→ Determine applicable departments
→ Generate clearance requests
→ Finance verification
→ Library verification
→ Hostel verification
→ Transportation verification
→ Laboratory verification
→ Department verification
→ Aggregate clearance
→ CLEARED
→ Enable applicable Registrar services.

Run independent departmental checks in parallel.

Provide direct resolution buttons for outstanding obligations.

================================================================
44. CENTRAL WORKFLOW MANAGEMENT
================================================================

Extend existing:

WorkflowsHub.jsx
WorkflowController.java
WorkflowAndEventBusTest.java

Preserve actual existing workflow IDs and mappings.

Inspect W3, W11, W12 and W13 before extending.

Implement workflows for:

- Admission.
- Student Authorization.
- Academic Registration.
- Course Offering.
- Faculty Allocation.
- Timetable Approval.
- Attendance Correction.
- Condonation.
- Medical Leave.
- On Duty.
- Fee Waiver.
- Financial Clearance.
- Refund.
- Hostel Enrollment.
- Room Allocation.
- Room Change.
- Out Pass.
- Checkout.
- Transportation.
- Library Clearance.
- No Dues.
- Transfer Certificate.
- Official Transcript.
- Migration Certificate.
- Marks Verification.
- Marks Correction.
- Result Publication.
- Revaluation.
- Faculty Leave.
- Substitute Allocation.
- Internship Verification.
- Club Membership.
- Discipline.
- Graduation.

Workflow statuses:

DRAFT
SUBMITTED
PENDING
ASSIGNED
UNDER_REVIEW
RETURNED
RESUBMITTED
VERIFIED
APPROVED
REJECTED
PAYMENT_PENDING
PROCESSING
COMPLETED
CANCELLED
EXPIRED
FAILED

Every workflow must store:

- Workflow ID.
- Workflow type.
- Related business record.
- Applicant.
- Assigned role.
- Assigned user.
- Current authority.
- Current stage.
- Next stage.
- Required approvals.
- Completed approvals.
- Remarks.
- Attachments.
- Submission date.
- Deadline.
- Approval date.
- Rejection reason.
- History.
- Final outcome.

Support sequential approvals, parallel approvals, conditional stages, escalation, delegation, deadline reminders and controlled reopening.

================================================================
45. AUTOMATIC EVENT CONNECTIONS
================================================================

Implement reliable cross-module events:

ADMISSION_CONFIRMED
→ Student account and student master.

SEMESTER_ACTIVATED
→ Academic configuration availability.

COURSE_OFFERINGS_PUBLISHED
→ Eligible course lists.

FACULTY_ASSIGNED
→ Faculty dashboard and instructor access.

ADVISOR_ASSIGNED
→ Student authorization roster.

FEE_DEMAND_CREATED
→ Student invoice and faculty fee status.

PAYMENT_CONFIRMED
→ Financial clearance and dependent module updates.

FEE_VERIFIED_BY_ADVISOR
→ Authorization readiness.

STUDENT_AUTHORIZED
→ Registration eligibility recalculation.

REGISTRATION_OPENED
→ Student registration availability.

REGISTRATION_APPROVED
→ Course enrollment.

COURSE_ENROLLED
→ LMS, timetable, attendance and examination mappings.

TIMETABLE_PUBLISHED
→ Student and faculty schedules.

CLASS_RESCHEDULED
→ Updated sessions and notifications.

ATTENDANCE_SUBMITTED
→ Student attendance and examination eligibility.

ATTENDANCE_CORRECTED
→ Recalculate academic eligibility.

ASSIGNMENT_PUBLISHED
→ Student pending assignments.

ASSIGNMENT_EVALUATED
→ Assessment ledger.

MARKS_VERIFIED
→ Result processing readiness.

RESULT_PUBLISHED
→ SGPA, CGPA, academic progression and backlog updates.

CONDONATION_APPROVED
→ Examination eligibility recalculation.

HOSTEL_APPROVED
→ Room registration availability.

ROOM_ALLOCATED
→ Occupancy and student room information.

OUT_PASS_APPROVED
→ Gate verification availability.

LIBRARY_FINE_CREATED
→ Financial obligation.

LIBRARY_FINE_PAID
→ Library and clearance updates.

NO_DUES_CLEARED
→ Registrar application eligibility.

CERTIFICATE_ISSUED
→ Document download.

GRADUATION_APPROVED
→ Alumni transition eligibility.

PERMISSION_CHANGED
→ Effective access refresh.

Use transaction consistency, reliable event outbox, duplicate prevention, retry mechanisms and failed-event monitoring.

Do not rely on delayed event data for critical final eligibility decisions.

================================================================
46. ROLE-SPECIFIC DASHBOARD IMPLEMENTATION
================================================================

Every role must have a unique dashboard.

SUPER ADMIN:
System health, user statistics, access changes, failed events and service monitoring.

ADMIN:
Student strength, faculty strength, admission status, registrations, financial overview, attendance, examinations and campus operations.

DEAN:
School-wise and department-wise academic performance and approvals.

HOD:
Faculty workload, offerings, course allocation, registration progress, attendance shortage and academic approvals.

FACULTY:
Today's classes, pending attendance, assignment evaluation, marks entry, assigned students and authorized academic responsibilities.

FACULTY ADVISOR:
Student fee verification, pending authorization, registered students, unregistered students and course approvals.

STUDENT:
Registration readiness, courses, timetable, attendance, CGPA, pending fees, hall-ticket eligibility, hostel, library, assignments and applications.

ADMISSION:
Applications, documents, available seats, pending payments and confirmations.

FINANCE:
Collections, outstanding fees, pending transactions, waivers, settlement and reconciliation.

EXAM CONTROLLER:
Upcoming examinations, eligible students, blocked students, condonation, pending marks and result publication.

WARDEN:
Occupancy, pending applications, out passes, overdue students, electricity charges and checkout.

LIBRARIAN:
Inventory, issued books, overdue books, fines and clearance.

REGISTRAR:
Certificate applications, pending clearance, official documents and graduation.

Create equivalent operational dashboards for every remaining role based on their assigned responsibilities.

Every dashboard card must:

- Retrieve authoritative backend data.
- Display current figures.
- Support applicable filters.
- Navigate to the relevant filtered component.
- Update when connected business operations complete.

================================================================
47. DATABASE CONNECTION REQUIREMENTS
================================================================

Create or extend properly normalized entities for:

Users.
Roles.
Permissions.
Access packages.
Access delegations.
Role assignments.
Universities.
Campuses.
Schools.
Departments.
Programmes.
Regulations.
Batches.
Academic years.
Semesters.
Sections.
Students.
Faculty.
Admissions.
Student documents.
Curriculum.
Course master.
Course offerings.
Faculty allocations.
Faculty advisor allocations.
Student authorizations.
Financial clearances.
Registration windows.
Course registrations.
Course enrollments.
Timetables.
Class sessions.
Attendance.
Attendance corrections.
Assignments.
Submissions.
Quizzes.
Assessments.
Examinations.
Examination registrations.
Seating allocations.
Hall tickets.
Marks.
Results.
Grades.
Invoices.
Payment transactions.
Payment allocations.
Receipts.
Waivers.
Refunds.
Hostels.
Rooms.
Beds.
Hostel allocations.
Meter readings.
Gate passes.
Library books.
Book copies.
Book loans.
Fines.
Transport vehicles.
Routes.
Seats.
Clearance requests.
Clearance checks.
Certificate requests.
Issued documents.
Counselling.
Clubs.
Activities.
Internships.
CRT.
Placement.
Tickets.
Surveys.
Workflows.
Workflow history.
Notifications.
Audit history.
Event outbox.

Use stable common identifiers:

user_id
student_id
faculty_id
department_id
programme_id
academic_year_id
semester_id
section_id
course_id
course_offering_id
enrollment_id
authorization_id
invoice_id
payment_id
workflow_id
request_id

Implement:

- Foreign keys.
- Unique constraints.
- Appropriate indexes.
- Transaction management.
- Concurrency control.
- Duplicate prevention.
- Record ownership.
- Historical versions.
- Pagination.
- Database migrations.
- Referential integrity.
- Controlled archival.

Prevent duplicate registration, duplicate payment, overbooking and multiple unauthorized approvals.

================================================================
48. UI AND UX IMPLEMENTATION
================================================================

Create a professional enterprise university ERP interface.

Implement:

- Responsive sidebar.
- Dynamic nested navigation.
- Collapsible navigation groups.
- Navbar search.
- Breadcrumbs.
- Role switching.
- Academic year selector.
- Semester selector.
- Global search.
- Notifications.
- Profile dropdown.
- Calendar.
- Data tables.
- Advanced filters.
- Multi-select filters.
- Pagination.
- Bulk operations.
- Status badges.
- Workflow timelines.
- Approval cards.
- Progress indicators.
- Eligibility checklists.
- Multi-step forms.
- Document previews.
- Modal forms.
- Confirmation dialogs.
- PDF downloads.
- Excel reports.
- CSV imports.
- Toast notifications.
- Skeleton loaders.
- Empty states.
- Error boundaries.
- Mobile-friendly layouts.

Use consistent status colors:

Green:
Approved, completed, paid and eligible.

Yellow:
Pending, awaiting verification and under review.

Red:
Rejected, blocked, overdue and failed.

Blue:
Active, informational and processing.

Grey:
Inactive, unavailable and not applicable.

Always display textual status labels.

Example student registration checklist:

Academic Year             Active
Semester                  Active
Course Offerings          Published
Tuition Fee               Paid
Financial Clearance       Verified
Faculty Authorization     Pending
Academic Eligibility      Eligible
Registration Window       Open

Final Status:

REGISTRATION LOCKED

Reason:

Waiting for Faculty Advisor authorization.

Available actions:

View Faculty Advisor
Track Authorization
View Fee Receipt
Contact Support

After authorization:

Automatically update the checklist.

Change final status to:

REGISTRATION OPEN

Enable:

REGISTER NOW

Use similar eligibility interfaces for every dependent feature.

================================================================
49. COMPLETE END-TO-END TESTING
================================================================

Create realistic fictional demonstration data.

Test all roles and permission scopes.

Test the full academic workflow:

Admin creates academic year.
Admin creates semester.
HOD creates course offerings.
HOD assigns faculty.
HOD assigns faculty advisors.
Academic authority publishes courses.
Finance generates invoices.
Student pays fee in test environment.
Finance verifies payment.
Faculty advisor verifies fee.
Faculty advisor authorizes student.
Student registration unlocks.
Student selects courses.
Faculty approves registration.
Student receives registered courses.
Student timetable updates.
Faculty roster updates.
Faculty publishes material.
Student submits assignment.
Faculty takes attendance.
Attendance percentage updates.
Faculty enters internal marks.
Examination authority creates exams.
Student pays examination fee.
System calculates eligibility.
Student applies for condonation where required.
Authorized reviewer approves.
Hall ticket is generated.
Student receives examination seating.
Marks are entered.
Marks are verified.
Results are published.
CGPA is updated.
Student progression is calculated.
Student completes academic requirements.
Student returns library books.
Student completes hostel checkout.
Student applies for no dues.
Departments approve clearance.
Registrar issues certificates.
Student transitions to alumni.

Test negative scenarios:

- Unpaid student attempting registration.
- Paid student without faculty authorization.
- Registration before opening date.
- Registration after deadline.
- Student accessing another student's records.
- Faculty accessing another department.
- Faculty editing financial transactions.
- Unauthorized administrator modifying marks.
- Duplicate registration.
- Duplicate payment callbacks.
- Over-capacity course allocation.
- Hostel bed double booking.
- Transportation seat double booking.
- Timetable clashes.
- Invalid attendance submission.
- Invalid marks CSV.
- Unpublished result access.
- Blocked hall-ticket access.
- Expired gate pass.
- Pending library obligations.
- Pending hostel checkout.
- Unauthorized certificate download.
- Self-approval of financial adjustments.
- Expired delegated access.
- Failed event processing.
- Interrupted payment.
- Permission revocation during active sessions.

Fix all discovered defects.

================================================================
50. FINAL IMPLEMENTATION AND DELIVERY REQUIREMENTS
================================================================

Do not stop after producing an architecture document.

Implement the entire achievable workflow within the existing project.

For every role and every navbar item:

1. Inspect existing implementation.
2. Identify missing navbar entries.
3. Identify missing subcomponents.
4. Identify missing buttons.
5. Identify missing action handlers.
6. Define authorized roles.
7. Define action permissions.
8. Define approval requirements.
9. Define unlock conditions.
10. Implement database relationships.
11. Implement backend APIs.
12. Implement business logic.
13. Implement frontend components.
14. Connect role-based navigation.
15. Implement validations.
16. Implement notification triggers.
17. Implement automatic downstream updates.
18. Implement loading and error states.
19. Implement audit history.
20. Implement automated tests.
21. Verify end-to-end behavior.

Create and maintain a feature implementation matrix containing:

- Role.
- Navbar.
- Submenu.
- Component.
- Button.
- Action.
- Required permission.
- Required prerequisite.
- Approving authority.
- Current status.
- Next status.
- API endpoint.
- Database entity.
- Downstream component.
- Notification.
- Test status.

Use this matrix to ensure that no navbar, submenu, action or business workflow is missed.

Run:

- Backend compilation.
- Backend unit tests.
- Backend integration tests.
- Frontend build.
- Frontend component tests.
- API tests.
- Database migration tests.
- Permission tests.
- Approval workflow tests.
- Payment sandbox tests.
- Browser end-to-end tests.
- Responsive design tests.
- Cross-module synchronization tests.

Preserve existing functionality and tests.

Do not use real financial transactions or send real external notifications during testing.

Provide final documentation:

1. Complete university ERP architecture.
2. Complete role hierarchy.
3. Complete navbar for every role.
4. Complete subcomponent inventory.
5. Complete button action mapping.
6. Role-wise permission matrix.
7. Feature unlock matrix.
8. Approval hierarchy.
9. Academic lifecycle diagram.
10. Admission-to-graduation workflow.
11. Student portal unlocking workflow.
12. Faculty authorization workflow.
13. Database ER diagram.
14. Cross-module event mapping.
15. API endpoint documentation.
16. Workflow status diagrams.
17. Existing and newly created components.
18. Test accounts for authorized development use.
19. Test results.
20. Installation and execution instructions.
21. Remaining issues and genuine blockers.

Do not claim that a component is completed unless its intended actions, database persistence, permissions, dependencies and workflow have been implemented and verified.

The final application must operate as one interconnected university ERP.

Every action performed by one role must produce the correct authorized effect for other connected roles.

Example:

ADMIN creates semester
→ HOD offers courses
→ HOD assigns faculty
→ Finance generates semester fees
→ Student pays fees
→ Finance confirms payment
→ Faculty verifies fee clearance
→ Faculty authorizes student registration
→ Student registration portal unlocks
→ Student registers for courses
→ Faculty approves course selection
→ Student timetable updates
→ Faculty attendance roster updates
→ Student LMS activates
→ Faculty teaches and evaluates
→ Student attendance updates
→ Examination eligibility is calculated
→ Examination authority publishes hall tickets
→ Student takes examinations
→ Faculty submits marks
→ Examination authority publishes results
→ CGPA updates
→ Academic progression occurs
→ Student completes graduation requirements
→ Departments approve no dues
→ Registrar issues certificates
→ Alumni access activates.

Implement this same level of interconnected business logic for every component, every role, every submenu, every button and every approval throughout the ERP.

Make the application permission-controlled, database-driven, workflow-driven, institutionally configurable, responsive and fully functional.

Start by inspecting the existing repository, create the implementation inventory, then proceed with actual development, integration, testing and defect resolution.

Continue implementation systematically without stopping after analysis or producing only suggestions.
```