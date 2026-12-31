# Browser QA, 30 December 2026 (IST)

All actions used an isolated, synthetic in-memory H2 preview. No real campus records, emails or payments were used. End-to-end and page-render tests are distinguished.

## Verified with actual UI actions and observed downstream updates

- Admin sign-in, role-specific navigation and sign-out.
- Academic term creation, lifecycle advancement and publication, refresh persistence.
- Course offering publication and prevention of advancing before faculty allocation.
- Custom access package creation (Student View-Only preset), student user creation with custom package, faculty user creation.
- Student/faculty dropdowns populated from actual created accounts; section allocation S01 with 20 seats and meaningful timetable details; advisor assignment; authorization and registration stages unlocked.
- Fee demand creation: one ledger item, ₹1,000 (fictional). Explicit Test Gateway checkout captured, receipt appeared, ledger switched to PAID, due ₹0. No real payment.
- Faculty login, student search and Get, actual receipt and fee balance, Verify & Open changed access to OPEN.
- Student login, registration catalog showed actual offered course; Register, Drop, re-add, Save: status SUBMITTED awaiting review.
- Advisor sign-in and Approve registration: confirmed course, timetable and enrollment synchronized; Student Timetable showed actual course, section, room and named faculty on scheduled days.
- Student support ticket: fictional request appeared in Ticket Queue (1), OPEN and persisted in visible list.

## Pages opened and rendered (not proof of all controls or data flows)

Admin: Dashboard, Workflows, User Management, Packages & Permissions, Admissions (failed; see below), Fees & Payments, Attendance, Timetable, Hostel, Library, Registrar, Counselling, Ticketing, Transport, No Dues, Feedback, Career Choice, Clubs.
Faculty: all 13 Student Information subsections (List, Profile, End Exam Result, Internal Marks, Attendance Register, Download view, CGPA, Discipline, Fees, Fee Verification, Hostel, Timetable, Awards). Subsection navigation rendered. Fee Verification and Student Timetable were exercised with data; other subsection actions and exports still require test fixtures.
Student: Hallticket, Results, Attendance, LMS Courses, Assignments, Hostel, Quiz (incorrect route), CRT, Psychometric, PhD survey, Maintenance Ticket, Registration and Timetable. Existing pages often rely on empty/fake catalog fixtures; rendering alone does not establish full operation.

## Confirmed issues to resolve before signoff

1. Admissions desk renders a "Request failed (500)" alert while loading its ledger. Diagnose backend exception and test actual admissions registration with synthetic data.
2. Student can visit /portal/admin/users directly. Backend denies the request with HTTP 403, but frontend still renders Create User and other administrator UI. Add route-level authorization matching effective permissions, and retest direct URL and navigation.
3. Student Quizzes (/portal/klerp/quiz) opens a generic "Ticketing Support" module. Implement proper quiz component and real workflow or clearly present unavailable functionality; do not mislabel.
4. Fee demand semester dropdown hardcodes dates rather than fetching configured AcademicTerm. Other year/term selectors still expose stale defaults. Synchronize with backend term list.
5. Registration heading/subtitle incorrectly says "saved in ERP" while pending although the explicit status is correct. Clarify pending versus confirmed.
6. Dedicated roles, remaining campus flows, all buttons, import/export, payments beyond local stub, concurrency and production data integrations are not exhaustively validated. No claim that all components work until real action and backend result tests pass.

## Second increment (retests)

- Admissions desk now loads without the HTTP 500 error; the underlying list API was also tested with the integration fixture. Full admission-to-enrollment action sequence remains unverified.
- Student direct navigation to the administrator user URL now displays **Access restricted** instead of user-management controls.
- Student quiz page now shows the actual course quiz; after submitting the test attempt, the page displayed **Submitted · Score 1/1**.
- Institution governance page displays the six synthetic master nodes and three scoped responsibility assignments created by the integration smoke.
- Instructor assignment workspace displays the published test course assignment and graded submission, including **15/20** and feedback. Student assignment workspace displays **Graded: 15/20** and the same feedback.
- Student Results page displays the synchronized assignment record **DEMO101 / QA coursework / 2026-27 EVEN / 15/20 / Good analysis** alongside the separately verified exam result of 85 (A+).
- Fee demand term selector now loads configured terms, and registration subtitle differentiates submitted from confirmed registrations. Full browser retesting of every control and production-grade data integration remain open.

The assignment, quiz, scope and exam flows above were additionally exercised through real authenticated backend HTTP requests in the isolated database, not only as visual page renders.

## Third increment

- Original V2: separate ADMISSION role actually created and authenticated; Admission Desk and its navbar rendered, then the browser tab was handed over. A new tab was opened at Admission Home; other five tabs closed as requested. Prior preview connection failed while loading authorization.
- V3: redesigned responsive public landing rendered in the browser; its Sign In link opened the retained two-column red/dark login with simplified text, local texture, orbit effect and focus styling. Browser preview initially failed connecting to the API because the compiled Vite default targeted a separate localhost port. Corrected the production default to the same-origin API proxy and rebuilt.
- All 36 backend and 5 frontend automated tests pass. Actual authenticated network smoke passed full new admission chain, rejected unauthorized and premature actions, verified fee/receipt reassignment and Student registration ID activation. This is stronger evidence than static page rendering. Further browser verification is recorded below if completed.
- V3 Admission browser login: role-specific Home and expanded navigation verified. Admission Dashboard presented two applications and ₹15,000 captured in the isolated synthetic fixture. The actual document-review form was filled with the three verification checkboxes and synthetic review note, submitted, and showed Verified / Awaiting approval by another officer.
- Populated demo snapshot created and validated through actual authenticated APIs for every account. Browser testing does not substitute for backend and persistence checks; unexercised components are not marked passed.
