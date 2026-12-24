package com.nexus.backend.academic;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

@RestController
@RequestMapping("/api/academic")
@CrossOrigin(origins = "*")
public class AcademicExamController {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final CourseRepository courseRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarkRepository markRepository;
    private final CondonationRequestRepository condonationRepository;
    private final CourseRegistrationRepository registrationRepository;
    private final LmsSubmissionRepository submissionRepository;
    private final PermissionMatrixService permissionService;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final EventBusService eventBusService;
    private final DepartmentScopeGuard departmentScopeGuard;

    public AcademicExamController(
            UserRepository userRepository,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            CondonationRequestRepository condonationRepository,
            CourseRegistrationRepository registrationRepository,
            LmsSubmissionRepository submissionRepository,
            PermissionMatrixService permissionService,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this(userRepository, studentRepository, subjectRepository, null, attendanceRepository, markRepository,
                condonationRepository, registrationRepository, submissionRepository, permissionService,
                sodService, auditService, eventBusService, new DepartmentScopeGuard());
    }

    @Autowired
    public AcademicExamController(
            UserRepository userRepository,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            CourseRepository courseRepository,
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            CondonationRequestRepository condonationRepository,
            CourseRegistrationRepository registrationRepository,
            LmsSubmissionRepository submissionRepository,
            PermissionMatrixService permissionService,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService,
            DepartmentScopeGuard departmentScopeGuard
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.courseRepository = courseRepository;
        this.attendanceRepository = attendanceRepository;
        this.markRepository = markRepository;
        this.condonationRepository = condonationRepository;
        this.registrationRepository = registrationRepository;
        this.submissionRepository = submissionRepository;
        this.permissionService = permissionService;
        this.sodService = sodService;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
        this.departmentScopeGuard = departmentScopeGuard;
    }

    @GetMapping("/subjects")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<Subject> listSubjects() {
        if (courseRepository != null) {
            for (Course course : courseRepository.findAll()) {
                if (subjectRepository.findByCourseId(course.getId()).isEmpty()) {
                    subjectRepository.save(Subject.builder()
                            .name(course.getName())
                            .code("CRS-" + course.getId())
                            .course(course)
                            .credit(3)
                            .status("Optimal")
                            .build());
                }
            }
        }
        return subjectRepository.findAll();
    }

    @GetMapping("/attendance/roster")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.ATTENDANCE, action = PermissionAction.VIEW)
    public List<RosterStudentView> getAttendanceRoster(
            @RequestParam(required = false) String departmentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        DataScope scope = permissionService.resolveModuleScope(actor, ErpModule.ATTENDANCE);
        String effectiveDept = departmentScopeGuard.resolveEffectiveDepartment(actor, departmentId, scope);
        return studentRepository.findAll().stream()
                .filter(s -> scope != DataScope.SELF || actor.getUsername().equals(s.getInstitutionalId()))
                .filter(s -> effectiveDept == null || effectiveDept.equalsIgnoreCase(s.getBranch()))
                .limit(200)
                .map(s -> new RosterStudentView(
                        s.getInstitutionalId(),
                        s.getName(),
                        s.getBranch(),
                        s.getAttendancePercentage() == null ? 100 : s.getAttendancePercentage()
                ))
                .toList();
    }

    @PostMapping("/attendance/bulk")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<Attendance> recordBulkAttendance(
            @RequestBody List<AttendanceEntryRequest> requests,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        if (!permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.CREATE)
                && !permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.EDIT)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to mark attendance.");
        }
        sodService.assertPeriodOpen(ErpModule.ATTENDANCE, "CURRENT");
        List<Attendance> savedList = new ArrayList<>();
        for (AttendanceEntryRequest req : requests) {
            savedList.add(recordAttendance(req, userDetails));
        }
        return savedList;
    }

    @PostMapping("/attendance")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public Attendance recordAttendance(
            @RequestBody AttendanceEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        if (!permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.CREATE)
                && !permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.EDIT)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to mark attendance.");
        }
        sodService.assertPeriodOpen(ErpModule.ATTENDANCE, "CURRENT");
        Student student = studentRepository.findByInstitutionalId(request.studentInstitutionalId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        Subject subject = request.subjectId() == null ? null : subjectRepository.findById(request.subjectId()).orElse(null);

        Attendance saved = attendanceRepository.save(Attendance.builder()
                .student(student)
                .subject(subject)
                .date(request.date() == null ? LocalDate.now() : request.date())
                .status(request.status() == null ? AttendanceStatus.PRESENT : request.status())
                .build());

        recomputeStudentAttendance(student);
        return saved;
    }

    @PutMapping("/attendance/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.ATTENDANCE, action = PermissionAction.EDIT)
    @Transactional
    public Attendance updateAttendance(@PathVariable Long id, @RequestBody AttendanceEntryRequest request) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance record not found."));
        if (request.status() != null) attendance.setStatus(request.status());
        if (request.date() != null) attendance.setDate(request.date());
        if (request.subjectId() != null) {
            attendance.setSubject(subjectRepository.findById(request.subjectId()).orElse(null));
        }
        Attendance saved = attendanceRepository.save(attendance);
        if (attendance.getStudent() != null) recomputeStudentAttendance(attendance.getStudent());
        return saved;
    }

    @PostMapping("/condonation")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.ATTENDANCE, action = PermissionAction.VIEW)
    public CondonationRequest submitCondonation(
            @RequestBody CondonationSubmitRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return condonationRepository.save(CondonationRequest.builder()
                .studentUsername(userDetails.getUsername())
                .courseCode(request.courseCode())
                .attendancePct(request.attendancePct() == null ? 0.0 : request.attendancePct())
                .reason(request.reason())
                .proofUrl(request.proofUrl())
                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @GetMapping("/condonation")
    @PreAuthorize("isAuthenticated()")
    public List<CondonationRequest> listCondonations(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = getCurrentUser(userDetails);
        if (actor.getRole() == Role.STUDENT) {
            return condonationRepository.findByStudentUsernameOrderByCreatedAtDesc(actor.getUsername());
        }
        return condonationRepository.findAll();
    }

    @PostMapping("/condonation/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public CondonationRequest approveCondonation(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        if (!permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.EDIT)
                && !permissionService.hasPermission(actor, ErpModule.ATTENDANCE, PermissionAction.APPROVE)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to approve condonation.");
        }
        CondonationRequest req = condonationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Condonation request not found."));
        if (actor.getRole() != Role.ADMIN) {
            sodService.assertCreatorNotApprover(req.getStudentUsername(), actor.getUsername(), "condonation");
        }
        req.setStatus("APPROVED");
        req.setApprovedBy(actor.getUsername());
        return condonationRepository.save(req);
    }

    @PostMapping("/condonation/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public CondonationRequest rejectCondonation(
            @PathVariable Long id,
            @RequestParam(defaultValue = "Insufficient proof") String reason,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        CondonationRequest req = condonationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Condonation request not found."));
        req.setStatus("REJECTED");
        req.setApprovedBy(userDetails.getUsername());
        auditService.record(userDetails.getUsername(), "ACADEMIC", ErpModule.ATTENDANCE,
                "CondonationRequest", String.valueOf(id), "REJECT_CONDONATION", "INFO", reason, "PENDING", "REJECTED");
        return condonationRepository.save(req);
    }

    @GetMapping("/marks")
    @PreAuthorize("isAuthenticated()")
    public List<MarkView> listMarks(
            @RequestParam(required = false) String departmentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        DataScope scope = permissionService.resolveModuleScope(actor, ErpModule.EXAMINATION);
        String effectiveDept = departmentScopeGuard.resolveEffectiveDepartment(actor, departmentId, scope);
        return markRepository.findAll().stream()
                .filter(m -> actor.getRole() != Role.STUDENT
                        || (m.getStudent() != null && actor.getUsername().equals(m.getStudent().getInstitutionalId())))
                .filter(m -> effectiveDept == null || actor.getRole() == Role.STUDENT
                        || (m.getStudent() != null && effectiveDept.equalsIgnoreCase(m.getStudent().getBranch())))
                .map(m -> new MarkView(
                        m.getId(),
                        m.getStudent() == null ? "—" : m.getStudent().getInstitutionalId(),
                        m.getStudent() == null ? "—" : m.getStudent().getName(),
                        m.getSubject() == null ? "General" : m.getSubject().getName(),
                        m.getMarks(),
                        m.getGrade(),
                        m.getApprovalStatus() == null ? "DRAFT" : m.getApprovalStatus(),
                        m.getEnteredBy(),
                        m.getVerifiedBy()
                ))
                .toList();
    }

    @PostMapping("/marks")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.CREATE)
    @Transactional
    public Mark enterMarks(
            @RequestBody MarkEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        sodService.assertPeriodOpen(ErpModule.EXAMINATION, "CURRENT");
        Student student = studentRepository.findByInstitutionalId(request.studentInstitutionalId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found."));
        Subject subject = request.subjectId() == null ? null : subjectRepository.findById(request.subjectId()).orElse(null);

        Mark saved = markRepository.save(Mark.builder()
                .student(student)
                .subject(subject)
                .marks(request.marks())
                .grade(computeGrade(request.marks()))
                .approvalStatus("DRAFT")
                .enteredBy(actor.getUsername())
                .build());

        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.EXAMINATION,
                "Mark", String.valueOf(saved.getId()), "ENTER_MARKS", "INFO",
                "Marks entered for " + student.getInstitutionalId(), null, String.valueOf(request.marks()));
        return saved;
    }

    @PutMapping("/marks/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.EDIT)
    @Transactional
    public Mark updateMarks(
            @PathVariable Long id,
            @RequestBody MarkEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Mark mark = markRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mark record not found."));
        mark.setMarks(request.marks());
        mark.setGrade(computeGrade(request.marks()));
        if (request.subjectId() != null) {
            mark.setSubject(subjectRepository.findById(request.subjectId()).orElse(null));
        }
        return markRepository.save(mark);
    }

    @DeleteMapping("/marks/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.DELETE)
    public void deleteMark(@PathVariable Long id) {
        markRepository.deleteById(id);
    }

    @PostMapping("/marks/upload")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.UPLOAD)
    @Transactional
    public MarksUploadSummary uploadMarksCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "subjectId", required = false) Long subjectId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        Subject subject = subjectId == null ? null : subjectRepository.findById(subjectId).orElse(null);
        int imported = 0;
        List<String> skipped = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            boolean headerChecked = false;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty()) continue;
                String[] parts = line.split(",");
                if (parts.length < 2) {
                    skipped.add(line);
                    continue;
                }
                String studentId = parts[0].trim();
                String scoreStr = parts[1].trim();
                if (!headerChecked && scoreStr.equalsIgnoreCase("marks")) {
                    headerChecked = true;
                    continue;
                }
                headerChecked = true;
                int score;
                try {
                    score = Integer.parseInt(scoreStr);
                } catch (NumberFormatException ex) {
                    skipped.add(line);
                    continue;
                }
                Student student = studentRepository.findByInstitutionalId(studentId).orElse(null);
                if (student == null || score < 0 || score > 100) {
                    skipped.add(line);
                    continue;
                }
                markRepository.save(Mark.builder()
                        .student(student)
                        .subject(subject)
                        .marks(score)
                        .grade(computeGrade(score))
                        .approvalStatus("PUBLISHED")
                        .enteredBy(actor.getUsername())
                        .verifiedBy(actor.getUsername())
                        .build());
                imported++;
            }
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to parse CSV file: " + ex.getMessage());
        }
        return new MarksUploadSummary(imported, skipped.size(), skipped);
    }

    @PostMapping("/marks/{id}/verify")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.APPROVE)
    @Transactional
    public Mark verifyMarks(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        User actor = getCurrentUser(userDetails);
        sodService.assertPeriodOpen(ErpModule.EXAMINATION, "CURRENT");
        Mark mark = markRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mark record not found."));
        sodService.assertNotSelfOrDelegatedApproval(actor, mark.getEnteredBy(), ErpModule.EXAMINATION, "marks verification");
        mark.setApprovalStatus("VERIFIED");
        mark.setVerifiedBy(actor.getUsername());
        Mark saved = markRepository.save(mark);
        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.EXAMINATION,
                "Mark", String.valueOf(id), "VERIFY_FREEZE_MARKS", "INFO",
                "Marks verified & frozen", "DRAFT", "VERIFIED");
        eventBusService.publish(DomainEventType.MODULE_DATA_FINALISED, ErpModule.EXAMINATION,
                "PERIOD_LOCKS", "MARK-FROZEN-" + id, "{\"markId\":" + id + "}");
        return saved;
    }

    @PostMapping("/marks/{id}/publish")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.APPROVE)
    @Transactional
    public Mark publishMarks(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Mark mark = markRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mark record not found."));
        mark.setApprovalStatus("PUBLISHED");
        Mark saved = markRepository.save(mark);
        eventBusService.publish(DomainEventType.RESULT_PUBLISHED, ErpModule.EXAMINATION,
                "STUDENT_RECORDS", "MARK-" + id, "{}");
        return saved;
    }

    @GetMapping("/hall-ticket")
    @PreAuthorize("isAuthenticated()")
    public HallTicketResponse getHallTicket(
            @RequestParam(defaultValue = "0") double libraryFine,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = studentRepository.findByUser(getCurrentUser(userDetails))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found."));
        return evaluateHallTicket(student, libraryFine);
    }

    public HallTicketResponse evaluateHallTicket(Student student, double libraryFine) {
        List<String> blockers = new ArrayList<>();
        int attendance = student.getAttendancePercentage() == null ? 0 : student.getAttendancePercentage();
        double feeDue = student.getFeeDue() == null ? 0.0 : student.getFeeDue();

        if (attendance < 75) {
            blockers.add("Attendance below 75% (" + attendance + "%)");
        }
        if (feeDue > 0) {
            blockers.add("Pending fee dues: " + feeDue);
        }
        if (libraryFine > 0) {
            blockers.add("Pending library fine: " + libraryFine);
        }

        boolean eligible = blockers.isEmpty();
        String qrHash = eligible ? sha256(student.getInstitutionalId() + "|EXAM-ELIGIBLE") : null;
        return new HallTicketResponse(student.getInstitutionalId(), student.getName(), eligible, qrHash, blockers);
    }

    @PostMapping("/registrations")
    @PreAuthorize("hasRole('STUDENT')")
    public CourseRegistration registerCourse(
            @RequestBody CourseRegistrationRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return registrationRepository.save(CourseRegistration.builder()
                .studentUsername(userDetails.getUsername())
                .semester(request.semester())
                .courseCode(request.courseCode())
                .credits(request.credits())
                .status("SUBMITTED")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @GetMapping("/registrations/my")
    @PreAuthorize("hasRole('STUDENT')")
    public List<CourseRegistration> myRegistrations(@AuthenticationPrincipal UserDetails userDetails) {
        return registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(userDetails.getUsername());
    }

    @PostMapping("/lms/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public LmsSubmission submitAssignment(
            @RequestBody LmsSubmitRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return submissionRepository.save(LmsSubmission.builder()
                .assignmentId(request.assignmentId())
                .studentUsername(userDetails.getUsername())
                .submissionUrl(request.submissionUrl())
                .status("SUBMITTED")
                .submittedAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/lms/submissions/{id}/grade")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.EDIT)
    public LmsSubmission gradeSubmission(
            @PathVariable Long id,
            @RequestBody LmsGradeRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        LmsSubmission sub = submissionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Submission not found."));
        sub.setScore(request.score());
        sub.setGradedBy(userDetails.getUsername());
        sub.setStatus("GRADED");
        LmsSubmission saved = submissionRepository.save(sub);
        eventBusService.publish(DomainEventType.LMS_ASSESSMENT_GRADED, ErpModule.LMS,
                "EXAMINATION", "SUB-" + id, "{\"score\":" + request.score() + "}");
        return saved;
    }

    private void recomputeStudentAttendance(Student student) {
        List<Attendance> all = attendanceRepository.findByStudentId(student.getId());
        long present = all.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        int pct = all.isEmpty() ? 100 : (int) Math.round((present * 100.0) / all.size());
        student.setAttendancePercentage(pct);
        studentRepository.save(student);
        if (pct < 75) {
            eventBusService.publish(
                    DomainEventType.ATTENDANCE_BELOW_THRESHOLD,
                    ErpModule.ATTENDANCE,
                    "STUDENT,FACULTY,EXAMINATION",
                    student.getInstitutionalId(),
                    "{\"attendancePct\":" + pct + "}"
            );
        }
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    private String computeGrade(int marks) {
        if (marks >= 90) return "O";
        if (marks >= 80) return "A+";
        if (marks >= 70) return "A";
        if (marks >= 60) return "B+";
        if (marks >= 50) return "B";
        if (marks >= 40) return "C";
        return "F";
    }

    private String sha256(String input) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest).substring(0, 16).toUpperCase();
        } catch (Exception e) {
            return "QR-VALID";
        }
    }

    public record AttendanceEntryRequest(String studentInstitutionalId, Long subjectId, LocalDate date, AttendanceStatus status) {}
    public record RosterStudentView(String institutionalId, String name, String branch, int attendancePercentage) {}
    public record MarkView(Long id, String studentId, String studentName, String subjectName, Integer marks, String grade, String approvalStatus, String enteredBy, String verifiedBy) {}
    public record MarksUploadSummary(int imported, int skippedCount, List<String> skippedRows) {}
    public record CondonationSubmitRequest(String courseCode, Double attendancePct, String reason, String proofUrl) {}
    public record MarkEntryRequest(String studentInstitutionalId, Long subjectId, int marks) {}
    public record HallTicketResponse(String studentId, String studentName, boolean eligible, String qrHash, List<String> blockers) {}
    public record CourseRegistrationRequest(String semester, String courseCode, int credits) {}
    public record LmsSubmitRequest(Long assignmentId, String submissionUrl) {}
    public record LmsGradeRequest(Double score) {}
}
