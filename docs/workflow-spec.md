```text
Act as a Senior Enterprise Software Architect, University ERP Domain Expert, Full-Stack Developer, Database Architect, UI/UX Designer and Workflow Automation Engineer.

Your task is to analyze, improve, integrate and complete my existing University ERP application into a fully functional, interconnected, production-oriented university management system inspired by the functional structure of KL University ERP.

The ERP must support complete university operations from admission to graduation, including role-based access control, dynamic permissions, academic management, financial management, campus management, approval workflows, automatic data synchronization and real-time dashboard updates.

Do not create disconnected pages, dummy buttons, static dashboards, hardcoded records, isolated modules or frontend-only functionality.

Every component must have a real business workflow, backend implementation, database integration, authorization, validation, approval mechanism, notification system and connection with its dependent components.

==================================================
1. ANALYZE THE EXISTING PROJECT
==================================================

Before implementing anything, inspect the complete existing project.

Analyze:

- Frontend source code.
- Backend source code.
- Existing React components.
- Existing Spring Boot controllers.
- Existing services and repositories.
- Database entities and relationships.
- Authentication and authorization.
- Existing access packages.
- Existing API endpoints.
- Existing workflow engine.
- Existing event bus and event outbox.
- API Gateway configuration.
- Eureka service discovery.
- Razorpay integration.
- Existing navbar structure.
- Existing routes and query parameters.
- Existing frontend and backend tests.
- Existing dashboard components.
- Existing application configuration.

Preserve the existing working architecture, technology stack, database records, navigation structure, component names and functional implementations wherever possible.

Reuse and extend existing components.

Do not rebuild working functionality unnecessarily.

Identify incomplete components, missing dependencies, incorrect permissions, broken workflows, duplicate implementations and disconnected APIs.

Implement the missing functionality and connect all components.

Continue using the existing technologies where applicable:

Frontend:
- React.js
- Existing styling framework
- React Router
- Existing API client
- Responsive component architecture

Backend:
- Java Spring Boot
- Spring Security
- Existing authentication mechanism
- Spring Data JPA
- Existing relational database
- API Gateway
- Eureka Service Registry
- Existing workflow engine
- Event-driven communication
- Razorpay payment integration

Maintain a modular architecture with clearly separated business responsibilities.

==================================================
2. UNIVERSAL COMPONENT IMPLEMENTATION RULE
==================================================

For every existing and newly created component, implement the following:

1. Component purpose.
2. Responsible role.
3. Authorized roles.
4. Read permissions.
5. Create permissions.
6. Update permissions.
7. Delete or archive permissions.
8. Approval permissions.
9. Rejection permissions.
10. Verification permissions.
11. Publishing permissions.
12. Export and import permissions.
13. Access delegation permissions.
14. Required input information.
15. Data validation.
16. Prerequisite conditions.
17. Previous connected component.
18. Next connected component.
19. Complete business workflow.
20. Database operations.
21. API operations.
22. Status transitions.
23. Approval hierarchy.
24. Automatic downstream updates.
25. Dashboard synchronization.
26. Notifications.
27. Error handling.
28. Audit history.
29. Search and filtering.
30. Reports and downloads.
31. Loading, empty and error states.
32. Cancellation and correction workflow.
33. Record ownership restrictions.
34. Academic year and semester restrictions.
35. Automated tests.

Every action button must perform its intended operation.

Every form must save validated information to the backend.

Every approval must update the related records.

Every rejection must contain a reason.

Every dependent component must automatically reflect approved changes.

Every restricted operation must be protected at the backend.

==================================================
3. ROLE-BASED ACCESS CONTROL AND ACCESS DELEGATION
==================================================

Preserve the existing roles:

- ADMIN
- STUDENT
- FACULTY
- WARDEN
- ADMISSION

Extend the system to support the following roles through configurable access packages:

- SUPER_ADMIN
- UNIVERSITY_ADMIN
- DEAN
- HOD
- PROGRAM_COORDINATOR
- ACADEMIC_COORDINATOR
- COURSE_COORDINATOR
- FACULTY_ADVISOR
- FACULTY
- CLASS_INCHARGE
- ADMISSION_OFFICER
- FINANCE_OFFICER
- ACCOUNTANT
- EXAM_CONTROLLER
- EXAM_COORDINATOR
- REGISTRAR
- LIBRARIAN
- WARDEN
- HOSTEL_MANAGER
- TRANSPORT_MANAGER
- PLACEMENT_OFFICER
- CRT_TRAINER
- COUNSELLOR
- CLUB_COORDINATOR
- HR_MANAGER
- INFRASTRUCTURE_MANAGER
- SUPPORT_AGENT
- SECURITY_OFFICER
- STUDENT
- PARENT
- ALUMNI

Support multiple roles for a single user.

Example:

A faculty member can simultaneously be:

- Faculty
- Faculty Advisor
- Course Coordinator
- Class Incharge
- Counsellor

The user should receive the combined authorized permissions within the assigned organizational scope.

Implement configurable action permissions:

- VIEW
- VIEW_OWN
- VIEW_ASSIGNED
- VIEW_DEPARTMENT
- VIEW_ALL
- CREATE
- EDIT
- DELETE
- ARCHIVE
- APPROVE
- REJECT
- VERIFY
- ASSIGN
- ALLOCATE
- AUTHORIZE
- OPEN
- CLOSE
- LOCK
- UNLOCK
- PUBLISH
- UNPUBLISH
- IMPORT
- EXPORT
- DOWNLOAD
- UPLOAD
- REOPEN
- CANCEL
- DELEGATE
- REVOKE
- MANAGE
- AUDIT

Separate permissions into four layers:

1. Module access.
2. Component access.
3. Action-level access.
4. Record-level and field-level access.

Also support workflow-based access.

Example:

A student may have permission to access Academic Registration, but the registration form remains locked until faculty authorization, financial clearance and registration-window requirements are satisfied.

Implement permission scopes based on:

- University.
- Campus.
- School.
- Department.
- Programme.
- Academic year.
- Batch.
- Semester.
- Section.
- Course.
- Assigned students.
- Assigned hostel.
- Individual record.

Implement temporary permissions with start date, expiry date, reason and automatic revocation.

No user should be able to grant permissions beyond their authorized delegation scope.

No user should approve their own sensitive application, fee waiver, marks correction or permission escalation unless an explicitly configured exception exists.

==================================================
4. SUPER ADMIN WORKFLOW
==================================================

Super Admin is responsible for complete ERP governance.

Provide access to:

- University configuration.
- Campus configuration.
- All administrative modules.
- User management.
- Role management.
- Access package management.
- Permission management.
- Workflow configuration.
- Approval hierarchy.
- System configuration.
- API Gateway monitoring.
- Eureka services.
- Audit logs.
- Event outbox.
- Integration settings.
- System reports.
- Backup configuration.
- System maintenance.

Super Admin can:

- Create university administrators.
- Create roles and access packages.
- Assign department-level administrators.
- Configure module permissions.
- Enable or disable modules.
- Configure approval authorities.
- Configure academic policies.
- Configure fee policies.
- Configure attendance policies.
- Configure examination policies.
- Configure grading policies.
- Configure application deadlines.
- Configure integration settings.
- Review permission change history.
- Revoke access.

Maintain audit records for every administrative modification.

Sensitive financial and academic record changes must follow controlled correction workflows.

==================================================
5. UNIVERSITY ADMIN WORKFLOW
==================================================

University Admin manages university-wide operations within assigned permissions.

Implement the following configuration hierarchy:

University
→ Campus
→ School or College
→ Department
→ Programme
→ Specialization
→ Regulation
→ Academic Batch
→ Academic Year
→ Semester
→ Section
→ Course Offering
→ Student Enrollment.

University Admin should be able to:

- Create departments.
- Create programmes.
- Configure specializations.
- Configure academic regulations.
- Create academic batches.
- Create academic years.
- Create odd, even and summer semesters.
- Create sections.
- Set section capacities.
- Configure buildings and classrooms.
- Configure laboratories.
- Assign HODs.
- Assign department coordinators.
- Create faculty accounts.
- Manage students.
- Configure academic calendars.
- Configure holidays.
- Configure working days.
- Configure examination periods.
- Configure registration windows.
- Configure fee structures.
- Configure grading systems.
- Monitor all university operations.
- Generate institutional reports.

All created master data must automatically become available in dependent forms throughout the ERP.

Do not use hardcoded academic years, semesters, departments, courses or fee amounts.

==================================================
6. USER MANAGEMENT AND PACKAGES
==================================================

Extend the existing components:

- Users.jsx
- RbacGovernance.jsx
- AccessPackageService.java
- DashboardLayout.jsx
- SidebarNav.jsx
- App.jsx

User Management must support:

- Create user.
- Edit user.
- Activate user.
- Deactivate user.
- Suspend user.
- Restore user.
- Assign role.
- Assign access package.
- Assign department.
- Assign designation.
- Assign reporting authority.
- Assign additional responsibilities.
- Reset account credentials.
- Manage active sessions.
- View access history.
- View user activity.
- Bulk import users.
- Export authorized user data.

Packages and Permissions must support:

- Create custom packages.
- Clone existing packages.
- Rename packages.
- Assign modules.
- Assign submodules.
- Assign individual actions.
- Configure read-only permissions.
- Configure approval permissions.
- Configure data visibility.
- Configure field restrictions.
- Configure temporary access.
- Assign packages to individual users.
- Assign packages to groups.
- Preview navbar for a selected role.
- Compare permission packages.
- Revoke packages.
- View permission audit history.

After permission changes, automatically regenerate authorized navigation and invalidate outdated authorization information.

A user must not access unauthorized functionality through direct URLs or API calls.

==================================================
7. ADMISSION MANAGEMENT WORKFLOW
==================================================

Component:
AdmissionsPage.jsx

Responsible roles:

- ADMISSION
- ADMISSION_OFFICER
- ADMIN
- FINANCE_OFFICER
- REGISTRAR

Complete workflow:

Create admission cycle
→ Configure offered programmes
→ Configure eligibility
→ Configure seat capacity
→ Open applications
→ Applicant registration
→ Personal information
→ Academic qualifications
→ Entrance examination details
→ Programme preference
→ Document upload
→ Application fee
→ Application submission
→ Document verification
→ Eligibility verification
→ Merit or selection processing
→ Seat allocation
→ Offer letter
→ Admission fee generation
→ Payment verification
→ Final admission approval
→ Student ID generation
→ Roll number generation
→ Student account activation
→ Programme and batch assignment
→ Student master record creation.

Admission Officer can:

- Create applications.
- Edit pending applications.
- Verify documents.
- Request missing documents.
- Review academic qualifications.
- Verify eligibility.
- Allocate available seats.
- Generate admission letters.
- Check payment status.
- Confirm admissions within permissions.
- Reject applications with reasons.
- Cancel admissions through authorized procedures.
- Generate admission reports.
- Filter applicants by department, programme and status.

After admission confirmation, automatically:

- Create student user account.
- Assign STUDENT_PACKAGE.
- Generate institutional student identity.
- Create student profile.
- Create academic enrollment.
- Assign programme and curriculum.
- Assign batch and semester.
- Create initial fee ledger.
- Enable permitted student services.
- Enable hostel application eligibility.
- Enable transportation application eligibility.
- Enable library membership eligibility.
- Update admission statistics.
- Update university dashboard.
- Send admission confirmation notification.

Prevent duplicate enrollment, duplicate roll numbers and over-allocation of seats.

==================================================
8. STUDENT MASTER INFORMATION
==================================================

Extend:

- StudentDirectory.jsx
- Profile.jsx

Maintain a centralized student master record containing:

- Student ID.
- Roll number.
- Registration number.
- Admission number.
- Full name.
- Profile photograph.
- Date of birth.
- Contact information.
- Permanent address.
- Current address.
- Guardian information.
- Emergency contact.
- Academic documents.
- Department.
- Programme.
- Specialization.
- Regulation.
- Batch.
- Academic year.
- Current semester.
- Section.
- Faculty advisor.
- Counsellor.
- Academic status.
- Financial status.
- Hostel status.
- Transportation status.
- Discipline status.
- Graduation status.

Implement all existing Student Information subcomponents:

1. End Exam Result.
2. Fee Details By RollNo.
3. Internal Exam Marks.
4. Student Attendance Register.
5. Student Attendance Register Download.
6. Student Awards and Achievements.
7. Student CGPA.
8. Student Discipline Issues.
9. Student Fee Verification.
10. Student List.
11. Student Profile.
12. Student Timetable.

Provide a unified student detail page with connected tabs.

The student directory must retrieve authoritative information from academic, attendance, finance, examination, hostel and other responsible services.

Students can edit permitted personal fields.

Changes to official records such as name, date of birth, programme, roll number and academic identity must require an authorized correction workflow.

Faculty can access assigned students only.

HOD can access students within their authorized department.

Warden can access necessary information about assigned hostel residents.

Admission staff can access admission-related student information.

Restrict sensitive information based on role and purpose.

==================================================
9. FACULTY AND EMPLOYEE MANAGEMENT
==================================================

Create or extend FacultyManagementPage.jsx.

Workflow:

Create employee record
→ Verify employee details
→ Assign employee ID
→ Assign department
→ Assign designation
→ Assign reporting authority
→ Assign access package
→ Assign academic responsibilities
→ Allocate courses
→ Allocate sections
→ Assign timetable
→ Activate faculty dashboard.

Faculty management must support:

- Employee profile.
- Qualifications.
- Experience.
- Department.
- Designation.
- Employment status.
- Joining date.
- Course specialization.
- Assigned subjects.
- Assigned sections.
- Teaching workload.
- Faculty availability.
- Leave applications.
- Substitute faculty allocation.
- Counselling assignments.
- Student advisor allocation.
- Examination duties.
- Faculty performance reports.

HOD can:

- Assign courses.
- Assign faculty advisors.
- Assign class incharge.
- Allocate teaching responsibilities.
- Approve faculty leave.
- Assign substitute faculty.
- Review workload.
- Monitor attendance submissions.
- Review assessment progress.
- Approve departmental academic operations.

When faculty allocation changes, automatically update authorized course access, student lists, timetable, attendance permissions, LMS permissions and marks-entry permissions.

Preserve historical teaching records.

==================================================
10. COMPLETE ACADEMIC YEAR AND SEMESTER WORKFLOW
==================================================

This is a critical workflow.

Implement academic operations based on an actively selected academic year, semester, department, programme, batch and regulation.

Example:

Academic Year: 2026-2027
Semester Type: Even Semester
Programme: B.Tech
Department: CSE
Batch: 2024-2028
Semester: 6
Section: CSE-06

The complete workflow must be:

University Admin creates academic year
→ Creates even semester
→ Configures start and end dates
→ Configures academic calendar
→ HOD selects applicable curriculum
→ Department creates semester course offerings
→ Assigns course coordinators
→ Assigns faculty members
→ Assigns sections
→ Configures course capacity
→ Configures prerequisites
→ Configures credit requirements
→ Finance generates semester fee demands
→ Academic coordinator opens faculty authorization
→ Faculty advisor reviews assigned students
→ Faculty checks academic eligibility
→ Faculty verifies authoritative fee status
→ Faculty authorizes individual students
→ Student registration portal becomes available
→ Student selects eligible courses
→ System validates course selection
→ Registration approval is completed
→ Student enrollment is confirmed
→ Timetable is updated
→ Courses appear in student portal
→ LMS access is activated
→ Attendance roster is generated
→ Assessments become available
→ Examination eligibility is calculated
→ Examination is conducted
→ Results are published
→ CGPA is updated
→ Student progresses to next semester.

Every stage must have:

- Responsible role.
- Status.
- Deadline.
- Required conditions.
- Action buttons.
- Validation.
- Approval history.
- Notification.
- Connected component updates.

Provide semester statuses:

- DRAFT
- CONFIGURED
- COURSE_OFFERING_OPEN
- FACULTY_AUTHORIZATION_OPEN
- REGISTRATION_OPEN
- REGISTRATION_CLOSED
- CLASSES_ACTIVE
- EXAMINATION_ACTIVE
- RESULT_PROCESSING
- RESULTS_PUBLISHED
- COMPLETED
- ARCHIVED

Support multiple academic years and semesters while preserving historical records.

==================================================
11. COURSE CREATION AND COURSE OFFERING
==================================================

Extend:

- Courses.jsx
- CourseList.jsx
- InstructorCourses.jsx
- MyCourses.jsx

Create separate concepts for:

- Course Master.
- Curriculum.
- Course Offering.
- Faculty Allocation.
- Section Allocation.
- Student Enrollment.

Course Master fields:

- Course code.
- Course name.
- Course description.
- Course category.
- Course type.
- Credits.
- Lecture hours.
- Tutorial hours.
- Practical hours.
- Skill hours.
- Prerequisites.
- Syllabus.
- Learning outcomes.
- Internal marks.
- External marks.
- Passing requirements.
- Applicable regulations.

Course Offering workflow:

HOD selects academic year
→ Selects semester
→ Selects programme
→ Selects batch
→ Selects curriculum
→ Selects courses
→ Configures compulsory subjects
→ Configures professional electives
→ Configures open electives
→ Configures laboratories
→ Configures seat capacity
→ Assigns section
→ Assigns faculty
→ Configures course registration rules
→ Submits for academic approval
→ Authorized coordinator approves
→ Publishes semester offerings.

Only published and applicable offerings should appear during student registration.

Course coordinators can manage assigned course structures, assessment plans and approved teaching materials.

Faculty members can manage allocated sections and assigned courses.

Students can view eligible offerings and confirmed registrations.

==================================================
12. FACULTY AUTHORIZATION AND STUDENT PORTAL ACCESS
==================================================

Create a dedicated Faculty Student Authorization component.

Recommended component:

StudentAuthorizationPage.jsx

This is a mandatory business workflow.

Provide faculty advisors with the following filters:

- Academic year.
- Odd or even semester.
- Department.
- Programme.
- Batch.
- Semester.
- Section.
- Student roll number.
- Student name.
- Registration status.
- Fee status.
- Authorization status.
- Academic eligibility.

Display assigned students in a table with:

- Student photograph.
- Roll number.
- Name.
- Programme.
- Semester.
- Previous CGPA.
- Backlogs.
- Previous semester status.
- Required semester fee.
- Paid amount.
- Outstanding amount.
- Approved waiver.
- Payment verification status.
- Academic eligibility.
- Discipline restrictions.
- Registration authorization.
- Registration completion status.
- Actions.

Faculty Advisor can:

- View assigned students.
- Review student academic history.
- Review previous semester performance.
- Check backlogs.
- View applicable curriculum.
- Check academic eligibility.
- Review confirmed fee status.
- Verify that financial requirements are satisfied.
- Authorize student registration.
- Return authorization for clarification.
- Block authorization with reason.
- Revoke authorization through a controlled workflow.
- Bulk authorize eligible assigned students.
- View registration progress.
- Review selected courses.
- Approve or return registrations.

Faculty verification must use authoritative finance records.

Faculty must not independently modify payment records, mark unpaid invoices as paid or create unauthorized fee waivers.

Financial overrides require authorized finance approval.

Implement separate statuses:

Financial status:

- NOT_GENERATED
- UNPAID
- PARTIALLY_PAID
- PAYMENT_PENDING
- PAID
- WAIVER_APPROVED
- INSTALLMENT_APPROVED
- FINANCIALLY_CLEARED

Faculty authorization status:

- NOT_REVIEWED
- UNDER_REVIEW
- AUTHORIZED
- ON_HOLD
- REJECTED
- REVOKED

Registration status:

- LOCKED
- ELIGIBLE
- OPEN
- DRAFT
- SUBMITTED
- APPROVED
- REGISTERED
- RETURNED
- CANCELLED

The student registration portal must open only when all applicable conditions are satisfied:

- Student account is active.
- Semester is active for registration.
- Registration window is open.
- Applicable curriculum is published.
- Courses are offered.
- Financial clearance is satisfied.
- Faculty authorization is completed.
- Academic eligibility is satisfied.
- No applicable blocking restriction exists.

Implement backend eligibility evaluation.

Example:

Student A has paid the semester fee but faculty authorization is pending.

Display:

"Registration locked. Waiting for faculty advisor authorization."

Student B has faculty approval but payment is pending.

Display:

"Registration locked. Complete semester fee payment."

Student C has completed both requirements but registration has not started.

Display:

"Registration opens on the configured date."

Student D satisfies all requirements.

Display:

"Registration is available. Register your courses."

Students must retain access to fee payment, profile, support and relevant status information while academic registration is locked.

Provide an authorization history showing who authorized access, date, time, reason, academic year and semester.

==================================================
13. STUDENT ACADEMIC REGISTRATION
==================================================

Extend AcademicRegistrationPage.jsx.

Implement:

- Regular Course Registration.
- Betterment Course Registration.
- Fail/ReCourse Registration.
- Detain Course Registration.
- Certificate Course Registration.

Regular registration workflow:

Student opens registration
→ System evaluates eligibility
→ Displays selected academic year and semester
→ Loads applicable curriculum
→ Displays compulsory courses
→ Displays available electives
→ Displays course faculty
→ Displays credits
→ Displays available seats
→ Displays applicable timetable slots
→ Student selects courses
→ System validates requirements
→ Student saves draft
→ Student previews selection
→ Student submits registration
→ Faculty advisor reviews when required
→ Faculty approves or returns
→ Registration is confirmed
→ Registration acknowledgement is generated.

Validate:

- Minimum credits.
- Maximum credits.
- Course prerequisites.
- Course capacity.
- Timetable clashes.
- Duplicate subjects.
- Programme restrictions.
- Previous academic results.
- Backlog requirements.
- Financial clearance.
- Registration deadlines.
- Faculty authorization.
- Seat availability.

After confirmed registration, automatically:

- Create course enrollment records.
- Update My Courses.
- Update student timetable.
- Update faculty student roster.
- Activate course materials.
- Activate assignments.
- Activate quizzes.
- Activate course attendance.
- Update examination subject mapping.
- Update internal assessment eligibility.
- Update faculty registration dashboard.
- Update student dashboard.
- Generate registration acknowledgement.
- Send confirmation notification.

Betterment registration:

Previous passed subject
→ Check improvement eligibility
→ Generate applicable fee
→ Payment confirmation
→ Academic approval
→ Register for improvement examination
→ Publish revised result according to grading policy.

Fail/ReCourse registration:

Failed subject
→ Identify eligible repeat offering
→ Generate applicable fee
→ Faculty approval
→ Confirm enrollment
→ Enable relevant classes or examination
→ Update backlog status after passing.

Detain registration:

Detained subject
→ Review detention reason
→ Check repeat eligibility
→ Academic approval
→ Required payment
→ Repeat course enrollment
→ Attendance and assessment activation.

Certificate registration:

Published certificate course
→ Student application
→ Eligibility validation
→ Payment if applicable
→ Course enrollment
→ Assessment
→ Completion certificate.

Support add, drop, withdrawal and registration correction through configurable deadlines and approvals.

==================================================
14. TIMETABLE MANAGEMENT
==================================================

Extend TimeTablePage.jsx.

Timetable inputs:

- Academic calendar.
- Academic year.
- Semester.
- Department.
- Programme.
- Section.
- Course offerings.
- Faculty availability.
- Teaching workload.
- Classrooms.
- Laboratories.
- Room capacity.
- Working days.
- Time slots.
- Break periods.
- Holidays.

Workflow:

Academic coordinator creates timetable
→ Assigns courses
→ Assigns faculty
→ Assigns classrooms
→ Assigns laboratory sessions
→ System checks conflicts
→ HOD reviews
→ Timetable is published
→ Student and faculty timetables synchronize
→ Class sessions are generated
→ Attendance becomes available.

Provide:

- Daily view.
- Weekly view.
- Monthly view.
- Student timetable.
- Faculty timetable.
- Section timetable.
- Classroom timetable.
- Laboratory timetable.
- CRT timetable.
- Examination timetable.

Implement:

- Create class.
- Edit class.
- Cancel class.
- Reschedule class.
- Assign substitute faculty.
- Change classroom.
- Add extra class.
- Generate recurrent sessions.
- Detect faculty clashes.
- Detect student clashes.
- Detect room clashes.
- Detect capacity conflicts.

When a student registers for courses, update their personal timetable automatically.

When faculty changes, update faculty timetable and access.

When a class is cancelled, exclude it from attendance calculations as applicable.

Notify affected students and faculty whenever a published schedule changes.

==================================================
15. ATTENDANCE MANAGEMENT
==================================================

Extend:

- MarkAttendance.jsx
- Attendance.jsx
- AttendanceRosterPage.jsx
- StudentDirectory.jsx
- ExamHub.jsx

Faculty workflow:

Faculty login
→ View today's timetable
→ Select scheduled class
→ Load confirmed enrolled students
→ Open attendance session
→ Mark attendance
→ Review attendance
→ Submit attendance
→ Lock attendance according to policy
→ Update student attendance percentage
→ Update academic reports
→ Recalculate examination eligibility.

Faculty actions:

- Mark individual attendance.
- Mark all present.
- Mark all absent.
- Search students.
- Save draft.
- Submit attendance.
- View attendance history.
- Request correction.
- Download attendance register.
- View shortage list.
- Submit authorized corrections.

Attendance statuses:

- PRESENT
- ABSENT
- LATE
- ON_DUTY
- MEDICAL_LEAVE
- EXCUSED
- CANCELLED

Student actions:

- View overall attendance.
- View subject-wise attendance.
- View date-wise attendance.
- View attended classes.
- View conducted classes.
- View absent dates.
- View attendance shortage.
- Calculate required future attendance.
- Submit attendance correction.
- Upload supporting documents.
- Track correction request.
- Apply for condonation.

Attendance correction workflow:

Student submits correction
→ Assigned faculty receives request
→ Faculty verifies attendance evidence
→ HOD approval if required
→ Update attendance
→ Recalculate percentage
→ Recheck examination eligibility
→ Notify student.

Preserve original attendance history.

Implement configurable attendance policy.

Use the existing documented default:

75 percent and above:
Attendance eligible.

65 percent to below 75 percent:
Eligible to apply for W3 condonation.

Below 65 percent:
Attendance ineligible under the configured default policy.

Support subject-level and aggregate rules according to university configuration.

==================================================
16. LMS, MATERIALS, ASSIGNMENTS AND QUIZZES
==================================================

Extend:

- InstructorCourses.jsx
- MyCourses.jsx
- Assignments.jsx
- KlerpModulePage.jsx
- ExamSectionPage.jsx
- FeedbackSurveyPage.jsx

Faculty can:

- Select assigned course.
- Upload syllabus.
- Upload handouts.
- Upload lecture notes.
- Upload PDF and PPT files.
- Add video links.
- Create modules.
- Create assignments.
- Configure submission deadlines.
- Create quizzes.
- Configure question banks.
- Configure assessment marks.
- Review submissions.
- Evaluate assignments.
- Provide feedback.
- Publish authorized scores.
- Download submission reports.

Student can:

- View registered courses.
- View syllabus.
- Access handouts.
- Download materials.
- Submit assignment.
- Resubmit where permitted.
- Attempt quiz.
- View released marks.
- View faculty feedback.
- Submit session feedback.

Workflow:

Confirmed course registration
→ Student receives course access
→ Faculty publishes learning material
→ Student accesses material
→ Faculty creates assessment
→ Student submits assessment
→ Faculty evaluates
→ Marks enter assessment ledger
→ Internal marks are calculated
→ Authorized marks are released
→ Student dashboard updates.

Automatically restrict student course access based on enrollment and academic policy.

==================================================
17. INTERNAL ASSESSMENT AND MARKS
==================================================

Extend:

- EnterMarks.jsx
- MarksLedgerPage.jsx
- ExamSectionPage.jsx

Course coordinator configures:

- Assessment components.
- Assignment weightage.
- Quiz weightage.
- Internal examination weightage.
- Practical marks.
- Project marks.
- Maximum marks.
- Passing marks.
- Assessment deadlines.

Faculty workflow:

Select academic year
→ Select semester
→ Select course
→ Select section
→ Select assessment
→ Load registered students
→ Enter marks manually or upload CSV
→ Validate marks
→ Save draft
→ Submit for verification
→ Course coordinator reviews
→ HOD approves where required
→ Examination authority publishes
→ Student views released marks.

Implement:

- CSV template download.
- CSV bulk upload.
- Student validation.
- Duplicate detection.
- Maximum mark validation.
- Absent status.
- Malpractice status.
- Missing marks detection.
- Assessment weightage validation.
- Marks calculation.
- Locked marks.
- Correction requests.
- Approval history.
- Marks version history.

Students must only see officially released marks.

Published marks cannot be silently overwritten.

==================================================
18. EXAMINATION MANAGEMENT
==================================================

Extend:

- ExamSectionPage.jsx
- ExamHub.jsx
- EnterMarks.jsx
- MarksLedgerPage.jsx
- Results.jsx
- AcademicExamController.java

Exam Controller can:

- Create examination cycles.
- Configure examination types.
- Select applicable academic years.
- Select semesters.
- Select subjects.
- Set examination dates.
- Configure examination fees.
- Publish examination notifications.
- Generate examination registration.
- Configure eligibility rules.
- Allocate examination halls.
- Allocate examination seating.
- Assign invigilators.
- Generate hall tickets.
- Manage examination attendance.
- Manage answer scripts.
- Manage evaluation.
- Verify marks.
- Approve results.
- Publish results.
- Manage revaluation.
- Manage supplementary examinations.

Complete examination workflow:

Create examination cycle
→ Select registered courses
→ Generate applicable exam charges
→ Open exam registration
→ Verify financial clearance
→ Check attendance eligibility
→ Check condonation status
→ Check active disciplinary restrictions
→ Check applicable library fines
→ Confirm eligible examination subjects
→ Allocate examination room
→ Allocate seat number
→ Generate hall ticket
→ Conduct examination
→ Record examination attendance
→ Evaluate answer scripts
→ Upload external marks
→ Verify final marks
→ Calculate results
→ Approve results
→ Publish results
→ Update SGPA and CGPA
→ Update academic progression.

Student Examination Section must include:

- End Exam Result.
- Exam Seating Room.
- In Sem Answer Scripts.
- Take an Exam.
- Internal Exam Marks.
- Examination Timetable.
- Examination Registration.
- Hall Ticket.
- Revaluation.
- Supplementary Examination.
- Betterment Examination.
- Backlog Status.

Online examinations must enforce configured attempt limits, examination windows, submission rules and answer persistence.

==================================================
19. HALL TICKET AND W3 CONDONATION
==================================================

Before generating a hall ticket, evaluate:

- Active enrollment.
- Registered examination subjects.
- Academic eligibility.
- Financial clearance.
- Examination fee status.
- Applicable library dues.
- Attendance percentage.
- Approved condonation.
- Active suspension.
- Examination timetable.
- Seating allocation.

Display an eligibility checklist with:

- Requirement.
- Current status.
- Required status.
- Blocking reason.
- Responsible department.
- Resolution action.
- Direct navigation button.

Example:

Attendance: 71.50 percent.
Action: Apply for Condonation.

Library Fine: Rs.250.
Action: Pay Now.

Examination Fee: Pending.
Action: Complete Payment.

Faculty Verification: Pending.
Action: Track Request.

W3 workflow:

Student submits condonation application
→ Uploads supporting documents
→ Faculty verifies
→ HOD reviews
→ Authorized academic authority approves or rejects
→ Applicable fee is generated if configured
→ Payment verification if required
→ Update condonation status
→ Recalculate examination eligibility
→ Enable hall ticket when all requirements pass.

Condonation approval must preserve actual recorded attendance.

Students must not bypass eligibility checks through direct hall-ticket URLs.

==================================================
20. RESULTS, SGPA AND CGPA
==================================================

Extend Results.jsx.

Result calculation must use:

- Confirmed enrollment.
- Internal assessment marks.
- External examination marks.
- Practical marks.
- Course credits.
- Grade boundaries.
- Passing requirements.
- Regulation-specific rules.
- Repeat course policies.
- Betterment policies.
- Withheld result rules.

Workflow:

Marks submitted
→ Marks verified
→ Internal and external marks consolidated
→ Grade calculated
→ Credits calculated
→ SGPA calculated
→ CGPA calculated
→ Examination authority approves
→ Results published
→ Student notified
→ Academic history updated
→ Backlogs updated
→ Next-semester eligibility updated.

Student can:

- View semester-wise marks.
- View subject-wise grades.
- View earned credits.
- View SGPA.
- View CGPA.
- Download grade sheet.
- View backlog subjects.
- Apply for revaluation.
- Apply for betterment.
- Apply for supplementary examination.

Revaluation workflow:

Student applies
→ Pay applicable fee
→ Examination cell verifies
→ Assign authorized evaluator
→ Revised marks submitted
→ Approval completed
→ Result version updated
→ SGPA and CGPA recalculated
→ Student notified.

Keep previous result versions and revision history.

==================================================
21. CENTRAL FINANCE AND FEE MANAGEMENT
==================================================

Extend FeePaymentsPage.jsx.

Preserve existing query-based navigation:

- ledger
- structure
- quickpay
- receipts
- waivers
- head
- verify

Implement a centralized financial ledger for:

- Admission fees.
- Semester tuition fees.
- Examination fees.
- Hostel fees.
- Transportation fees.
- Library fines.
- Electricity charges.
- Registration fees.
- Re-registration fees.
- Betterment fees.
- Certificate fees.
- Condonation fees.
- Laboratory dues.
- Other authorized charges.

Finance Officer can:

- Configure fee structures.
- Assign fee structures.
- Generate semester demands.
- Generate individual invoices.
- Configure due dates.
- Configure installments.
- Approve authorized concessions.
- Review scholarships.
- Approve fee waivers.
- Verify offline payments.
- Reconcile online payments.
- Process authorized refunds.
- Generate financial reports.
- Review pending transactions.
- Resolve payment disputes.

Student can:

- View My Payments.
- View semester fee structure.
- View outstanding amount.
- View payment history.
- Pay hostel fee.
- Pay tuition fee.
- Pay examination fee.
- Pay certificate fee.
- Pay re-registration fee.
- Pay dues.
- Verify online payment.
- Download receipts.
- Submit payment issue requests.
- Apply for eligible waivers.

Payment workflow:

Responsible module generates charge
→ Central ledger creates invoice
→ Student opens payment component
→ Selects invoice
→ Backend creates Razorpay order
→ Student completes checkout
→ Backend verifies payment
→ Reconcile transaction
→ Allocate payment to correct invoice
→ Update financial status
→ Generate receipt
→ Notify originating module
→ Recalculate dependent eligibility
→ Update dashboard.

Never trust frontend payment confirmation alone.

Implement verified payment callbacks, duplicate prevention, transaction reconciliation, failed payment recovery and refund tracking.

When tuition payment is confirmed:

- Update student financial status.
- Update faculty fee-verification screen.
- Recalculate registration eligibility.

When examination payment is confirmed:

- Update hall-ticket eligibility.

When library fine is paid:

- Update library ledger.
- Recalculate library clearance.

When hostel payment is confirmed:

- Update hostel allocation workflow.

When certificate payment is confirmed:

- Continue certificate processing.

Maintain financial audit history.

==================================================
22. HOSTEL MANAGEMENT
==================================================

Extend:

- HostelRequestPage.jsx
- HostelPage.jsx

Preserve existing student tabs:

1. Request Hostel Enrollment.
2. Room Registration.
3. Power Meter Details.
4. Apply Out Pass.
5. My Hostel Room Info.

Create hostel master configuration:

- Hostel building.
- Block.
- Floor.
- Room.
- Room category.
- Bed number.
- Occupancy capacity.
- Room charges.
- Facilities.
- Meter information.
- Assigned warden.

Hostel workflow:

Student submits hostel application
→ Warden verifies eligibility
→ Checks availability
→ Approves, rejects or waitlists
→ Student selects available preferences
→ Room and bed reservation
→ Hostel invoice generation
→ Payment verification
→ Confirm allocation
→ Check-in
→ Activate resident services.

Warden can:

- View assigned hostel residents.
- Review applications.
- Approve enrollment.
- Allocate rooms.
- Allocate beds.
- Change rooms.
- Manage occupancy.
- Record check-in.
- Record checkout.
- Manage electricity readings.
- Review out-pass requests.
- Monitor overdue returns.
- Review hostel complaints.
- Approve hostel clearance.
- Generate hostel reports.

Student can:

- Apply for hostel.
- Track application.
- Select available room preferences.
- Pay hostel charges.
- View assigned room.
- View roommate information permitted by policy.
- View electricity consumption.
- Apply for room change.
- Apply for out pass.
- Submit maintenance complaint.
- Apply for checkout.

Out-pass workflow:

Student submits destination, reason and return time
→ Warden reviews
→ Approval or rejection
→ Generate valid gate pass
→ Security verifies departure
→ Record exit
→ Record return
→ Close pass
→ Alert warden for overdue return.

Electricity workflow:

Record previous reading
→ Record current reading
→ Validate consumption
→ Calculate charges
→ Allocate charges according to policy
→ Generate fee demand
→ Payment verification
→ Update hostel dues.

Hostel checkout workflow:

Student applies
→ Room inspection
→ Damage assessment
→ Final meter reading
→ Outstanding charge calculation
→ Payment settlement
→ Warden approval
→ Release room and bed
→ Update hostel clearance.

Prevent duplicate room allocation and overbooking.

==================================================
23. LIBRARY MANAGEMENT
==================================================

Extend LibraryPage.jsx.

Preserve:

- Titles List.
- My Book Borrowings.
- My Dues History.

Create librarian management functionality:

- Books.
- Authors.
- Publishers.
- Categories.
- ISBN.
- Individual book copies.
- Accession numbers.
- Rack locations.
- Availability.
- Membership.
- Issue and return.
- Renewal.
- Reservations.
- Lost books.
- Damaged books.
- Fine configuration.
- Fine history.
- Library clearance.

Workflow:

Student membership activated
→ Search available books
→ Request or issue book
→ Validate borrowing limit
→ Record borrowing
→ Set return date
→ Send due-date notification
→ Return or renew
→ Calculate applicable fine
→ Generate central financial charge
→ Verify payment
→ Update circulation
→ Recalculate library clearance.

Student can:

- Search titles.
- View availability.
- View issued books.
- View borrowing history.
- View pending returns.
- View fines.
- Pay fines.
- Apply for renewal.
- View library clearance.

Librarian can manage inventory and circulation.

Unreturned books must remain visible as outstanding obligations even if existing fines have been paid.

==================================================
24. TRANSPORTATION MANAGEMENT
==================================================

Extend TransportationPage.jsx.

Preserve:

- Student Bus Registration.
- Student Bus Seat Info.

Transport Manager can:

- Create routes.
- Create pickup locations.
- Configure stops.
- Register buses.
- Assign drivers.
- Configure vehicle capacity.
- Set transportation fees.
- Allocate seats.
- Manage route changes.
- Approve cancellations.
- Generate occupancy reports.
- Approve transportation clearance.

Workflow:

Student selects transportation service
→ Selects route
→ Selects pickup point
→ Checks availability
→ Seat reservation
→ Transportation invoice
→ Payment confirmation
→ Seat allocation
→ Bus pass generation
→ Student dashboard update.

Handle seat changes, waitlists, cancellations and transport clearance.

==================================================
25. NO DUES CLEARANCE
==================================================

Extend NoDueClearancePage.jsx.

Preserve:

- My Dues/Fines.
- Apply for No Dues.
- Application Status.

Workflow:

Student submits no-dues application
→ System determines applicable departments
→ Creates parallel departmental clearance requests
→ Finance checks outstanding charges
→ Library checks books and fines
→ Hostel checks checkout and charges
→ Transportation checks pending obligations
→ Laboratory checks equipment
→ Academic department checks applicable obligations
→ Responsible officers approve their sections
→ System consolidates clearance
→ Generate final CLEARED status
→ Enable applicable registrar services.

Department statuses:

- NOT_APPLICABLE
- PENDING
- UNDER_REVIEW
- ACTION_REQUIRED
- CLEARED
- REJECTED

Provide individual clearance cards containing:

- Department.
- Responsible authority.
- Outstanding amount.
- Pending obligation.
- Current status.
- Remarks.
- Resolve button.
- Last updated time.

Automatically recheck relevant clearance conditions after payment, book return, equipment return or hostel checkout.

Do not require clearance from services the student never used unless university policy requires it.

Prevent stale clearance from authorizing a restricted service when a new applicable obligation has been recorded before final issuance.

==================================================
26. REGISTRAR OFFICE
==================================================

Extend:

- RegistrarOfficePage.jsx
- KlerpModulesController.java

Implement:

- Transfer Certificate.
- Official Transcript.
- Migration Certificate.
- Bonafide Certificate.
- Provisional Certificate.
- Degree Certificate.
- Duplicate Certificate.
- Academic Record Correction.
- Student Verification.
- My Circulars List.
- University Announcements.

Preserve the documented no-dues prerequisite for Transfer Certificate, Official Transcript and Migration Certificate.

Use existing W11, W12 and W13 definitions after inspecting their actual backend mappings.

Workflow:

Student selects certificate
→ Backend evaluates prerequisites
→ Check CLEARED no-dues status where required
→ Check academic eligibility
→ Upload supporting documents
→ Submit application
→ Generate applicable certificate fee
→ Verify payment
→ Registrar reviews information
→ Accept, return or reject
→ Generate official document
→ Authorized approval or signature
→ Issue certificate
→ Enable download
→ Store issuance history.

Registrar can:

- Review applications.
- Verify academic records.
- Verify clearance.
- Approve certificates.
- Return applications.
- Reject with reason.
- Generate certificates.
- Reissue documents.
- Publish circulars.
- Target circulars by campus, department, programme, semester or role.
- Track document issuance.

Provide unique document numbers and authorized document-verification functionality.

==================================================
27. COUNSELLING DIARY
==================================================

Extend CounsellingDiaryPage.jsx.

Workflow:

Assign counsellor
→ Allocate students
→ Review authorized academic indicators
→ Identify students requiring support
→ Schedule counselling
→ Notify student
→ Conduct session
→ Record confidential notes
→ Create action plan
→ Schedule follow-up
→ Track completion.

Student can:

- View assigned counsellor.
- Request appointment.
- View scheduled session.
- View shared recommendations.
- Submit follow-up information.

Counsellor can:

- Manage assigned students.
- View authorized attendance and academic summaries.
- Schedule sessions.
- Record confidential notes.
- Create follow-up tasks.
- Record session outcomes.

Restrict confidential counselling information independently from ordinary student records.

==================================================
28. CLUBS, ACTIVITIES AND SIL POINTS
==================================================

Extend ClubsAndActivitiesPage.jsx.

Implement:

- Register to Club.
- Club Events.
- My SIL Points.
- Projects and Consultations.
- Fellowships and Internships.
- Trainings List.

Club workflow:

Coordinator creates club
→ Opens registration
→ Student applies
→ Coordinator approves
→ Membership activated
→ Events become available
→ Student registers
→ Participation verified
→ Applicable SIL points awarded
→ Achievement profile updated.

Internship workflow:

Student submits internship information
→ Uploads offer letter
→ Faculty verifies
→ Department approves
→ Student submits progress
→ Uploads completion certificate
→ Faculty verifies completion
→ Academic or achievement credit updated.

Prevent duplicate award points for the same activity.

==================================================
29. CRT, CAREER CHOICE AND PLACEMENTS
==================================================

Extend:

- CrtTrainingPage.jsx
- CareerChoicePage.jsx
- PsychometricTestsPage.jsx
- TimeTablePage.jsx

Preserve:

- CRT Courses.
- CRT Attendance.
- CRT Timetable.
- Career Choice.
- 16PF.
- Reasoning Test.
- Quantitative Aptitude.
- Verbal Aptitude.
- MPQ.

Implement career pathways:

- Placement.
- Higher education.
- Government examination.
- Entrepreneurship.
- Research.
- Other configured pathways.

Workflow:

Student selects career preference
→ Completes applicable assessments
→ Receives authorized recommendations
→ Training coordinator assigns CRT courses
→ Student enrolls
→ Training timetable generated
→ CRT attendance recorded
→ Training assessments conducted
→ Progress updated
→ Placement readiness reviewed.

Create placement management:

- Company registration.
- Job opportunities.
- Eligibility criteria.
- Application deadlines.
- Student applications.
- Resume management.
- Shortlisting.
- Interview scheduling.
- Selection rounds.
- Offer letters.
- Placement statistics.

Placement eligibility can use configured academic requirements, CGPA, backlogs, programme, graduation year and company requirements.

Psychometric assessment information must have restricted visibility.

==================================================
30. INFRASTRUCTURE AND TICKETING
==================================================

Extend:

- KlerpModulePage.jsx
- TicketingSupportPage.jsx

Preserve:

- Infra Software List.
- Submit Feedback.
- Ticketing Support.

Ticket workflow:

User creates ticket
→ Selects category
→ Selects priority
→ Adds description
→ Uploads supporting files
→ Ticket ID generated
→ Automatically assign department
→ Responsible agent accepts
→ Investigation
→ Resolution
→ User confirmation
→ Close or reopen
→ Collect feedback.

Route tickets automatically:

ERP login issues → IT support.
Payment issues → Finance.
Attendance issues → Assigned academic department.
Examination issues → Examination cell.
Hostel issues → Warden.
Library issues → Librarian.
Transportation issues → Transport Manager.
Infrastructure issues → Maintenance department.

Implement:

- Ticket status tracking.
- Assignment.
- Reassignment.
- Escalation.
- Service deadlines.
- Internal notes.
- User replies.
- Attachments.
- Resolution history.
- Reopening.
- Reporting.

==================================================
31. FEEDBACK AND SURVEY MANAGEMENT
==================================================

Extend FeedbackSurveyPage.jsx.

Support:

- Faculty feedback.
- Course feedback.
- Session feedback.
- CRT feedback.
- Hostel feedback.
- Infrastructure feedback.
- University feedback.
- PhD Exit Survey Feedback.

Workflow:

Authorized administrator creates survey
→ Selects eligible audience
→ Configures questions
→ Configures anonymity
→ Sets opening and closing dates
→ Publishes survey
→ Eligible users submit responses
→ Prevent duplicate submission
→ Aggregate responses
→ Generate authorized reports
→ Assign improvement actions
→ Track resolution.

Respect anonymity settings and restrict raw response access.

==================================================
32. STUDENT DISCIPLINE MANAGEMENT
==================================================

Implement a dedicated discipline workflow connected to StudentDirectory.jsx.

Authorized faculty can report incidents.

Workflow:

Incident reported
→ Supporting evidence submitted
→ Assigned authority reviews
→ Student receives notification
→ Student submits explanation
→ Authorized committee reviews
→ Decision recorded
→ Applicable restrictions activated
→ Appeal process if applicable
→ Restriction expires or is revoked
→ Dependent eligibility is recalculated.

Support:

- Warning.
- Advisory.
- Authorized fine.
- Temporary restriction.
- Examination restriction.
- Suspension.
- Appeal.
- Case closure.

Only authorized decisions should create restrictions.

A submitted allegation alone must not automatically suspend student access.

==================================================
33. STAFF LEAVE AND SUBSTITUTE FACULTY
==================================================

Implement:

Faculty submits leave application
→ HOD reviews
→ Check affected classes
→ Identify available substitute
→ Allocate substitute faculty
→ Update timetable
→ Grant temporary attendance access
→ Notify students
→ Record substitute teaching
→ Revoke temporary access after completion.

If leave is rejected, preserve the original timetable.

If no substitute is available, allow an authorized class cancellation or rescheduling workflow.

==================================================
34. CENTRAL WORKFLOW ENGINE
==================================================

Extend:

- WorkflowsHub.jsx
- WorkflowController.java
- Existing workflow services.
- Existing workflow event bus.
- Existing event outbox.

Inspect and preserve existing workflow IDs.

Implement configurable workflows for:

- Admission approval.
- Student authorization.
- Academic registration.
- Course offering approval.
- Attendance condonation.
- Attendance correction.
- Fee waiver.
- Payment verification.
- Refund.
- Hostel enrollment.
- Room allocation.
- Out pass.
- Room change.
- Hostel checkout.
- Transport registration.
- Library clearance.
- No dues clearance.
- Transfer certificate.
- Official transcript.
- Migration certificate.
- Bonafide certificate.
- Marks submission.
- Marks correction.
- Result publication.
- Revaluation.
- Profile correction.
- Faculty leave.
- Internship verification.
- Discipline review.
- Graduation approval.

Workflow statuses:

- DRAFT
- SUBMITTED
- PENDING
- ASSIGNED
- UNDER_REVIEW
- RETURNED
- RESUBMITTED
- APPROVED
- REJECTED
- PAYMENT_PENDING
- PROCESSING
- COMPLETED
- CANCELLED
- EXPIRED
- FAILED

Workflow Hub tabs:

- My Applications.
- Pending My Approval.
- Assigned to Me.
- Department Applications.
- Returned for Correction.
- Approved.
- Rejected.
- Completed.
- Overdue.
- University Lifecycle.
- Workflow History.
- Event Outbox for authorized administrators.

Every workflow must maintain:

- Workflow ID.
- Workflow type.
- Applicant.
- Related record.
- Current stage.
- Assigned department.
- Assigned role.
- Assigned reviewer.
- Approval sequence.
- Priority.
- Submission date.
- Due date.
- Remarks.
- Attachments.
- Status history.
- Final outcome.

Support sequential approvals, parallel approvals, conditional approvals, escalation, delegation, reminders and automatic completion where authorized.

==================================================
35. REAL-TIME CROSS-MODULE CONNECTIONS
==================================================

Use the existing event architecture to connect modules.

Implement or map equivalent business events:

ADMISSION_CONFIRMED
→ Create student record, account and initial fee demand.

SEMESTER_CREATED
→ Enable semester configuration.

COURSE_OFFERING_PUBLISHED
→ Update eligible course lists.

FACULTY_ASSIGNED
→ Update instructor access and timetable.

FEE_DEMAND_CREATED
→ Update student ledger.

PAYMENT_CONFIRMED
→ Update financial clearance and originating component.

STUDENT_AUTHORIZED
→ Recalculate registration availability.

REGISTRATION_OPENED
→ Notify eligible students.

COURSE_REGISTERED
→ Update LMS, timetable, attendance and examination mapping.

COURSE_DROPPED
→ Update future academic access according to policy.

TIMETABLE_PUBLISHED
→ Generate class sessions and update calendars.

ATTENDANCE_SUBMITTED
→ Recalculate attendance and examination eligibility.

ATTENDANCE_CORRECTED
→ Recalculate attendance and related academic conditions.

ASSIGNMENT_EVALUATED
→ Update internal assessment ledger.

MARKS_SUBMITTED
→ Create verification request.

MARKS_PUBLISHED
→ Update results, SGPA, CGPA and academic progression.

CONDONATION_APPROVED
→ Recalculate examination eligibility.

HOSTEL_ALLOCATED
→ Update occupancy and student room information.

LIBRARY_FINE_CREATED
→ Create financial charge and clearance obligation.

LIBRARY_FINE_PAID
→ Update library obligations.

BOOK_RETURNED
→ Update library inventory and clearance.

NO_DUES_CLEARED
→ Enable applicable registrar services.

CERTIFICATE_ISSUED
→ Update document history and notify student.

GRADUATION_APPROVED
→ Update academic completion and alumni eligibility.

PERMISSION_CHANGED
→ Refresh authorized access.

Implement reliable event processing with transaction consistency, retry handling, idempotency, duplicate prevention and failure monitoring.

Critical eligibility and financial decisions must validate current authoritative records.

==================================================
36. ROLE-WISE DYNAMIC DASHBOARDS
==================================================

Extend:

- Overview.jsx
- DashboardPage.jsx

Create different dashboards for every role.

SUPER ADMIN DASHBOARD:

- Total universities or campuses.
- Total users.
- Active sessions.
- Role statistics.
- System health.
- Service availability.
- Failed events.
- Pending administrative actions.
- Audit activity.
- Integration status.

ADMIN DASHBOARD:

- Total students.
- Total faculty.
- Total departments.
- Active programmes.
- Current admissions.
- Semester registrations.
- Pending faculty authorizations.
- Fee collection.
- Outstanding fees.
- Attendance shortage.
- Upcoming examinations.
- Hostel occupancy.
- Library dues.
- Open complaints.
- Pending approvals.

HOD DASHBOARD:

- Department strength.
- Faculty workload.
- Course offerings.
- Faculty allocations.
- Registration progress.
- Unauthorized students.
- Attendance shortage.
- Pending attendance corrections.
- Pending marks approvals.
- Academic performance.
- Department approvals.

FACULTY DASHBOARD:

- Today's classes.
- Assigned courses.
- Assigned sections.
- Pending attendance.
- Assigned students.
- Pending fee verification.
- Pending student authorization.
- Student registration status.
- Assignment submissions.
- Pending evaluations.
- Internal marks entry.
- Attendance correction requests.
- Counselling appointments.
- Examination duties.

STUDENT DASHBOARD:

- Student profile.
- Current academic year.
- Current semester.
- Registration eligibility.
- Faculty authorization status.
- Financial clearance status.
- Course registration status.
- Today's timetable.
- Registered courses.
- Attendance percentage.
- Subject shortage.
- CGPA.
- Assignments.
- Examination schedule.
- Hall-ticket eligibility.
- Pending fees.
- Hostel information.
- Library dues.
- Transportation details.
- Pending applications.
- Notices and circulars.
- Career training.

WARDEN DASHBOARD:

- Total capacity.
- Occupied beds.
- Vacant beds.
- Pending applications.
- Out-pass requests.
- Students currently outside.
- Overdue returns.
- Electricity charges.
- Complaints.
- Checkout requests.
- Clearance requests.

ADMISSION DASHBOARD:

- Total applications.
- Verified applications.
- Pending documents.
- Confirmed admissions.
- Rejected applications.
- Available seats.
- Pending payments.
- Programme-wise admissions.

FINANCE DASHBOARD:

- Total invoiced amount.
- Total collection.
- Outstanding amount.
- Pending transactions.
- Failed payments.
- Refunds.
- Waivers.
- Daily collection.
- Department-wise collection.

EXAM CONTROLLER DASHBOARD:

- Upcoming examinations.
- Eligible students.
- Blocked students.
- Pending condonation.
- Seating allocation.
- Hall tickets generated.
- Pending marks.
- Result approval.
- Revaluation requests.

Create equivalent dashboards for Registrar, Librarian, Transport Manager, Placement Officer, Counsellor and other authorized roles.

Every dashboard card must fetch real backend data.

Every clickable dashboard card must navigate to the appropriate filtered component.

==================================================
37. DYNAMIC NAVBAR AND COMPONENT ROUTING
==================================================

Preserve the existing KL ERP-style navigation structure.

Use:

- DashboardLayout.jsx
- SidebarNav.jsx
- App.jsx
- AccessPackageService.java

Maintain navigation groups:

CORE PORTAL

- Home.
- Dashboard.
- ERP Workflows.
- Profile.
- Live Date and Day Operations.

ADMINISTRATION

- User Management.
- Packages and Permissions.
- University Configuration.
- Faculty Management.
- Eureka Services.
- Audit Logs.
- Workflow Configuration.

ADMISSIONS

- Admissions Desk.
- Document Verification.
- Seat Allocation.
- Enrollment.

ACADEMICS

- Student Information.
- Academic Registration.
- Faculty Authorization.
- Course Offerings.
- Courses.
- Attendance Register.
- LMS.
- Assignments.
- Handouts.
- Materials.
- Quizzes.
- Timetables.

EXAMINATIONS

- Exam Section.
- Internal Marks.
- Marks and CSV Upload.
- Marks Ledger.
- Hall Ticket.
- Exam Seating.
- Results.
- My CGPA.
- Revaluation.

FINANCE

- Fee Payments.
- Fee Structure.
- Fee Ledger.
- Receipts.
- Waivers.
- Online Verification.

CAMPUS SERVICES

- Hostel Management.
- Library.
- My Transportation.
- Infrastructure Related.
- Ticketing Support.
- Nodue.
- Registrar Office.
- Counselling Diary.
- Clubs and Activities.
- CRT.
- Career Choice.
- Psychometric Tests.
- Feedback.
- PhD Exit Survey Feedback.

Generate navigation dynamically using actual permissions.

Support:

- Expandable submenus.
- Active route highlighting.
- Query-parameter-based active tabs.
- Breadcrumbs.
- Searchable navigation.
- Role switching for authorized multi-role users.
- Pending action badges.
- Responsive sidebar.
- Read-only views.
- Restricted action visibility.

Business restrictions must provide meaningful explanations where the user is authorized to view the component.

==================================================
38. NOTIFICATION AND COMMUNICATION SYSTEM
==================================================

Implement centralized notifications for:

- Admission confirmation.
- Missing documents.
- Payment confirmation.
- Pending fees.
- Faculty authorization.
- Registration opening.
- Registration closing.
- Registration approval.
- Registration rejection.
- Course allocation.
- Timetable changes.
- Attendance shortage.
- Assignment deadlines.
- Quiz availability.
- Examination schedules.
- Hall-ticket availability.
- ConDonation decisions.
- Result publication.
- Hostel allocation.
- Out-pass decisions.
- Library return reminders.
- No-dues clearance.
- Certificate availability.
- Ticket updates.
- Circulars.

Each notification must include:

- Title.
- Message.
- Category.
- Priority.
- Recipient.
- Related record.
- Timestamp.
- Read status.
- Direct navigation link.

Implement in-app notifications and configured email or messaging integrations where available.

Provide notification preferences and history.

==================================================
39. DATABASE AND BACKEND ARCHITECTURE
==================================================

Create or extend normalized database entities covering:

- Users.
- Roles.
- Permissions.
- Access packages.
- User role assignments.
- Permission scopes.
- Universities.
- Campuses.
- Departments.
- Programmes.
- Regulations.
- Batches.
- Academic years.
- Semesters.
- Sections.
- Students.
- Faculty.
- Admissions.
- Documents.
- Curriculums.
- Courses.
- Course offerings.
- Faculty allocations.
- Faculty authorizations.
- Registrations.
- Course enrollments.
- Timetables.
- Class sessions.
- Attendance records.
- Attendance corrections.
- Assignments.
- Submissions.
- Quizzes.
- Assessments.
- Examination cycles.
- Examination registrations.
- Seating allocations.
- Hall tickets.
- Marks.
- Grades.
- Results.
- Financial invoices.
- Payments.
- Payment allocations.
- Receipts.
- Waivers.
- Refunds.
- Hostel buildings.
- Rooms.
- Beds.
- Hostel allocations.
- Meter readings.
- Gate passes.
- Library titles.
- Book copies.
- Book loans.
- Fines.
- Transport routes.
- Vehicles.
- Seats.
- Clearance requests.
- Clearance checks.
- Certificate applications.
- Issued documents.
- Counselling sessions.
- Clubs.
- Activities.
- Internships.
- CRT courses.
- Placement opportunities.
- Tickets.
- Feedback.
- Workflows.
- Workflow history.
- Notifications.
- Audit logs.
- Event outbox.

Implement proper:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Indexes.
- Transaction management.
- Referential integrity.
- Pagination.
- Search.
- Sorting.
- Database migrations.
- Optimistic or appropriate concurrency control.
- Created and updated timestamps.
- Record ownership.
- Historical versions.
- Soft deletion where appropriate.

Do not destroy existing data during schema changes.

==================================================
40. USER INTERFACE AND USER EXPERIENCE
==================================================

Design a professional enterprise-level university ERP.

Preserve existing design consistency while improving usability.

Implement:

- Responsive desktop, tablet and mobile layouts.
- Professional color palette.
- Consistent spacing.
- Clean typography.
- Collapsible sidebar.
- Sticky page headers where useful.
- Advanced data tables.
- Global search.
- Multi-select filters.
- Pagination.
- Sortable columns.
- Column visibility controls.
- Bulk actions.
- Confirmation dialogs.
- Form validation.
- Multi-step forms.
- Save draft.
- Status badges.
- Progress indicators.
- Workflow timelines.
- Approval history.
- Document previews.
- PDF downloads.
- Excel exports.
- CSV imports.
- Empty states.
- Skeleton loaders.
- Error messages.
- Success notifications.
- Accessible keyboard navigation.

Use meaningful status colors:

Green: Completed or approved.
Yellow: Pending or under review.
Red: Rejected or blocked.
Blue: Active or informational.
Grey: Inactive or not applicable.

Do not rely only on color to communicate status.

Each component should clearly show:

- What the user can do.
- What is pending.
- Why an action is blocked.
- Who is responsible for approval.
- What action is required next.
- When the deadline occurs.
- Where to resolve the blocking condition.

==================================================
41. SECURITY, PRIVACY AND AUDIT
==================================================

Implement:

- Backend authorization on every protected endpoint.
- Role and permission validation.
- Record ownership validation.
- Department and section restrictions.
- Secure user authentication.
- Secure password storage.
- Session expiration.
- Input validation.
- Safe document uploads.
- Sensitive data masking.
- Protected document downloads.
- Payment verification.
- Permission change history.
- Academic record versioning.
- Financial transaction history.
- Approval audit history.
- Controlled administrative overrides.

Audit records should contain:

- User ID.
- Role.
- Action.
- Module.
- Record ID.
- Previous value where appropriate.
- Updated value where appropriate.
- Timestamp.
- Reason.
- Approval reference.
- Operation outcome.

Prevent unauthorized privilege escalation, accidental duplicate submissions and invalid workflow transitions.

==================================================
42. COMPLETE END-TO-END WORKFLOW TESTING
==================================================

Create realistic fictional test data.

Include:

- Multiple departments.
- Multiple programmes.
- Multiple academic years.
- Odd and even semesters.
- Multiple sections.
- Faculty members.
- Faculty advisors.
- HODs.
- Students with different eligibility statuses.
- Paid students.
- Unpaid students.
- Students with approved waivers.
- Students with backlogs.
- Students with attendance shortages.
- Hostel residents.
- Transport users.
- Library borrowers.
- Examination records.
- Pending workflow applications.

Test the following complete scenario:

1. Admin creates academic year.
2. Admin creates even semester.
3. HOD publishes semester courses.
4. HOD assigns faculty.
5. Finance generates semester invoices.
6. Student pays semester fee using a test payment environment.
7. Finance status is verified.
8. Faculty advisor opens assigned student list.
9. Faculty verifies financial and academic eligibility.
10. Faculty authorizes student registration.
11. Student registration portal becomes available.
12. Student selects courses.
13. System validates credits and prerequisites.
14. Student submits registration.
15. Faculty approves registration where required.
16. Student timetable updates.
17. Student courses appear.
18. Faculty roster updates.
19. Faculty uploads materials.
20. Student submits assignment.
21. Faculty marks attendance.
22. Attendance percentage updates.
23. Faculty evaluates assignments.
24. Internal marks update.
25. Exam Controller creates examination.
26. Student pays examination fee.
27. Eligibility conditions are evaluated.
28. Student applies for condonation when applicable.
29. Authorized authority approves condonation.
30. Hall ticket is generated.
31. Student receives examination seating.
32. Faculty submits marks.
33. Examination authority publishes results.
34. SGPA and CGPA update.
35. Backlogs are identified.
36. Next-semester eligibility updates.
37. Student completes degree requirements.
38. Student returns library books.
39. Student completes hostel checkout.
40. Student applies for no dues.
41. Departments approve clearance.
42. Student applies for certificates.
43. Registrar verifies and issues certificates.
44. Student transitions to alumni eligibility.

Also test negative scenarios:

- Unpaid student attempting registration.
- Paid student without faculty authorization.
- Unauthorized faculty accessing another section.
- Student attempting direct access to locked registration.
- Duplicate student registration.
- Duplicate payment confirmation.
- Registration beyond deadlines.
- Conflicting timetable.
- Course capacity exceeded.
- Two users requesting the last available seat.
- Invalid CSV marks upload.
- Unauthorized marks modification.
- Unpublished results accessed by student.
- Attendance below required threshold.
- Pending library fine.
- Unreturned library book.
- Pending hostel checkout.
- Unauthorized certificate application.
- Revoked permission.
- Expired temporary access.
- Failed event processing.
- Network interruption during submission.

Resolve every discovered defect.

==================================================
43. FINAL IMPLEMENTATION REQUIREMENTS
==================================================

Do not stop after creating a workflow document or architecture plan.

Implement the workflows in the existing application.

Work systematically through the complete repository.

For each module:

- Inspect existing implementation.
- Identify missing features.
- Extend backend entities.
- Implement services.
- Implement controllers.
- Implement authorization.
- Implement frontend components.
- Connect APIs.
- Implement validations.
- Connect dependent modules.
- Implement workflow transitions.
- Implement notification triggers.
- Implement dashboard updates.
- Add automated tests.
- Verify functionality.

Do not leave placeholder buttons, fake successful responses, disconnected forms, TODO-only implementations or hardcoded production records.

Use configurable university policies wherever institutional decisions can vary.

Do not introduce real payment charges, send real external notifications or modify production data during testing.

Run and verify:

- Backend compilation.
- Backend unit tests.
- Backend integration tests.
- Frontend build.
- Frontend component tests.
- API integration tests.
- Permission tests.
- Workflow tests.
- Database migration tests.
- End-to-end browser tests.
- Responsive layout tests.
- Payment sandbox tests.
- Event processing tests.

Preserve all existing working tests.

Provide final documentation containing:

1. Complete ERP architecture.
2. Complete role-wise access matrix.
3. Complete module-wise access matrix.
4. Complete action-wise permission matrix.
5. Access delegation hierarchy.
6. Student portal unlocking conditions.
7. Faculty authorization workflow.
8. Component dependency diagram.
9. Database ER diagram.
10. Complete admission-to-graduation workflow.
11. Academic year and semester lifecycle.
12. API endpoint documentation.
13. Workflow approval hierarchy.
14. Event trigger and dependency mapping.
15. Database migration details.
16. Existing and newly created component names.
17. Test results.
18. Remaining limitations.
19. Local execution instructions.
20. Development test accounts and role information.
21. Deployment configuration instructions.

The final ERP must behave as one integrated university ecosystem.

The most important principle is that every university operation must create the correct downstream effect automatically.

For example:

Admin creates semester.
HOD offers courses.
Finance generates fees.
Student pays fees.
Faculty verifies eligibility.
Faculty authorizes registration.
Student registration portal opens.
Student registers for courses.
Timetable updates.
Faculty receives the student roster.
Course materials become accessible.
Attendance becomes active.
Assessments become available.
Marks are recorded.
Exam eligibility is calculated.
Hall ticket is generated.
Examinations are conducted.
Results are published.
CGPA is updated.
Academic progression is determined.

Apply this same level of interconnected business workflow to every single component in the entire ERP.

Ensure that every role knows what they can access, what they can modify, what they can approve, whose access they can authorize, what conditions must be satisfied and which components automatically update after their actions.

Continue implementation until all achievable requirements are completed, tested and documented. Report genuine blockers and unverified integrations accurately.

The final deliverable must be a working, interconnected, permission-controlled, database-driven University ERP application.
```