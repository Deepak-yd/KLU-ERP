# Smart LMS assignment priorities and assessments

The existing LMS module now includes an assignment priority planner and mixed
assessment workspaces.

## Student assignments

- Urgent (due within 24 hours), high priority (within 3 days), upcoming,
  undated, overdue, submitted and graded states. The planner ranks according
  to confirmed deadlines and reports why. No inferred marks weight or time
  estimate is fabricated.
- Search by title/course, filter by actual academic term and submission status,
  read assignment instructions, submit written solutions and/or HTTPS links,
  update an ungraded submission during the allowed window, and see confirmed
  scores and faculty feedback.
- The backend verifies enrollment and deadlines and returns only the
  authenticated student's submission to that student.

## Faculty and student exam workflow

Authorized staff create and publish assessments for their allocated sections,
with MCQ, written and coding question types, points, and scheduling. Students
see only assessments for their confirmed enrollment. MCQ is auto-scored.
Written and coding answers are manually graded by the assigned faculty or an
authorized administrator. Until the manual review finishes, an attempt is
marked pending review. Code is submitted as text; this release does not execute
arbitrary student code or claim an automated coding judge.

Protected scheduled exams use a server-authoritative deadline, explicit
fullscreen/camera/microphone preflight consent, local webcam preview, autosave,
resume and automatic deadline submission. Media remains local: no audio/video
recording, upload, biometric inference, or remote surveillance. Browser focus,
visibility, fullscreen exits and interrupted media may produce reviewable event
flags; these are not proof of misconduct. Students can safely leave/re-enter
or submit; a website cannot enforce OS-level lockdown or guarantee monitoring.

The nullable new attempt review and extended draft fields retain old MCQ
attempt/draft compatibility. Validate database migration and the actual
authorized flow on the deployment environment before using with real exams.
