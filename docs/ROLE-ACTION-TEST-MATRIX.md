# Role/action acceptance matrix (V3)

The two supplied specifications remain the source of requested scope. This matrix records implemented slices; it is not a claim of full 31-role compliance. The V3 portal currently supports the five base authentication roles and six scoped responsibilities. Browser rendering, authenticated HTTP behavior, and full production verification are different levels of evidence.

| Role | Navigation / action | Prerequisites | Persisted state / source | Downstream view | Acceptance test |
|---|---|---|---|---|---|
| Administrator | Institution / term & offering | Authorized scope, valid lifecycle | AcademicTerm, organization nodes, CourseOffering | Assigned HOD and course registration | V2 HTTP regression |
| HOD / coordinator | Allocate section & instructor | Correct institution scope, offering published | Section allocation | Faculty roster & student timetable | V2 HTTP scope regression |
| Finance officer | Create demand and record receipt | Scoped department, configured term, positive amount | FeeLedger | Student due, registration authorization | V2 HTTP regression |
| Faculty / advisor | Verify fees, approve registration | Assigned student, cleared ledger, term gate | RegistrationAccess, registrations, confirmed enrollment | Student timetable | V2 HTTP regression |
| Student | Submit coursework | Published assignment, enrolled, deadline open | LMS submission | Instructor assignment workspace | V2 HTTP regression |
| Faculty | Grade assignment | Assigned course/section, valid marks | Submission score and feedback | Student Results (assignment ledger) | V2 HTTP regression |
| Student | Submit quiz | Published quiz, enrollment, deadline | Quiz attempt and score | Faculty attempt list | V2 HTTP regression |
| Exam controller | Verify/publish marks | Verified mark, scope, correct lifecycle | Exam mark publication | Student result and CGPA | V2 HTTP regression |
| Admission officer | New application | Required fields, supported dept, unique active email | APPLIED application | Applications, verification queue | V3 test script |
| Admission officer | Record review | Three explicit manual review checks + evidence note | DOCS_VERIFIED, verifier, audit evidence | Independent approval queue | V3 test script |
| Different authorized officer | Approve application | DOCS_VERIFIED; positive merit rank; actor differs | MERIT_APPROVED | Admission Finance | V3 test script |
| Admission officer | Generate fee / resume payment | MERIT_APPROVED or existing pending order | PAYMENT_PENDING, FeeLedger, payment transaction | Admission Finance order + payment status | V3 test script |
| Admission officer | Confirm enrollment | Captured exact INR 15,000 registration payment for this application | ENROLLED, STUDENT account, Student, profile, ledger rebind, onboarding code | Enrollment, Student Records and Finance | V3 test script |
| Admitted student | Activate with one-time code | Correct ID and unused verification code, valid password | Student password/profile and code consumption | Student portal and admission status | V3 test script |
| All 5 login roles | Sidebar / quick links / direct routes | Effective VIEW permission + supported role + valid route | Role profile | Role-specific Home, nested menu, module search | V3 frontend tests; browser checks as separately listed |

## Still open

Programme seat-capacity reservation and vacancy reports, individual uploaded-document review and correction lanes, waitlist/rejection/cancellation/reconciliation, batch mapping and term fee setup for new enrollment, complete 31-role application and field/action-level policies, production data migration, live gateway/email, and all campus-module actions are not complete. The V3 admission review records a human's manual verification attestation; it does not automatically authenticate uploaded documents or determine academic eligibility. The fee amount is the existing project's configured example, not an assertion of official university charges.

## Populated V3 demo snapshot (2026-12-30)

- Admin: exactly 28 accounts in isolated database; twenty students and five faculty with scoped staff responsibilities.
- Faculty: five individual authenticated course-creation requests; ownership isolation (another faculty member's update denied); published and allocated five sections for 2027-28 ODD.
- Finance/adviser: twenty test tuition receipts, twenty access grants, twenty registration approvals; 40 confirmed course registrations and matching timetable entries, verified for every student.
- Student/faculty: five new coursework publish/submit/grade cycles with automatic grade sync to Student Results; five attendance entries.
- Warden/student: student gate-pass request, authorized approval, QR status returned to student, maintenance ticket creation and resolution.
- Library: admin added fictional catalog entry and student could read it.
- Admission: full identity/manual eligibility review, independent merit approval, local payment capture, enrollment, ID and activation verified on isolated HTTP fixture. Separate real Admission browser login and review action previously verified.
- Independent H2 query: 1 ADMIN, 1 ADMISSION, 5 FACULTY, 20 STUDENT, 1 WARDEN; 40 confirmed registrations and 20 paid ledgers in demo term; 5 sections; 6 submissions including historical fixture; 1 approved gate pass.
- These are executed API and persisted data checks, not a claim that every UI component was exercised. Five login roles and six scoped responsibilities are supported; the remaining enterprise specifications are tracked separately.
