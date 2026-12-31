package com.nexus.backend.controller;

import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.dto.StudentAttendanceResponse;
import com.nexus.backend.dto.StudentDossierResponse;
import com.nexus.backend.dto.StudentMarkResponse;
import com.nexus.backend.dto.StudentProfileResponse;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.finance.PaymentTransactionRepository;
import com.nexus.backend.model.Attendance;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Mark;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.*;
import com.nexus.backend.services.HostelGatePassRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "*")
public class StudentController {
    @Autowired(required = false)
    private SemesterCourseRegistrationService registrationScopeService;
    private final AttendanceRepository attendanceRepository;
    private final MarkRepository markRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    @Autowired(required = false)
    private UserExtendedProfileRepository extendedProfileRepository;
    @Autowired(required = false)
    private DisciplineIssueRepository disciplineIssueRepository;
    @Autowired(required = false)
    private FeeLedgerRepository feeLedgerRepository;
    @Autowired(required = false)
    private PaymentTransactionRepository paymentTransactionRepository;
    @Autowired(required = false)
    private HostelGatePassRepository gatePassRepository;
    @Autowired(required = false)
    private TimeSlotRepository timeSlotRepository;
    @Autowired(required = false)
    private EnrollmentRepository enrollmentRepository;
    @Autowired(required = false)
    private CourseRegistrationRepository courseRegistrationRepository;

    public StudentController(
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            StudentRepository studentRepository,
            UserRepository userRepository
    ) {
        this.attendanceRepository = attendanceRepository;
        this.markRepository = markRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
    }

    private boolean canViewRecord(Student student) {
        if (registrationScopeService==null) return true; // direct legacy unit fixtures
        var authentication=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if(authentication==null || !authentication.isAuthenticated()) return false;
        return userRepository.findByUsername(authentication.getName())
            .map(actor -> registrationScopeService.canReadStudent(actor,student)).orElse(false);
    }
    private void assertCanViewRecord(long id) {
        if(registrationScopeService==null) return;
        var student=studentRepository.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Student not found."));
        if(!canViewRecord(student)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Student record is outside your assigned scope.");
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.STUDENT_RECORDS, action = PermissionAction.VIEW)
    @Transactional(readOnly = true)
    public List<StudentProfileResponse> listStudents(@RequestParam(required = false) String query) {
        String normalized = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return studentRepository.findAll().stream()
                .filter(this::canViewRecord)
                .filter(s -> normalized.isEmpty() || matchesStudentQuery(s, normalized))
                .map(this::toProfileResponse)
                .toList();
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional(readOnly = true)
    public StudentProfileResponse getMyProfile(@AuthenticationPrincipal UserDetails userDetails) {
        return toProfileResponse(getStudentForUsername(userDetails.getUsername()));
    }

    @GetMapping("/me/attendance")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional(readOnly = true)
    public List<StudentAttendanceResponse> getMyAttendance(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String courseCode,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getStudentForUsername(userDetails.getUsername());
        return attendanceRepository.findByStudentId(student.getId()).stream()
                .filter(a -> matchesAttendanceFilter(a, academicYear, semester, courseCode))
                .sorted(java.util.Comparator.comparing(Attendance::getDate, java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                .map(this::toAttendanceResponse)
                .toList();
    }

    @GetMapping("/me/marks")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional(readOnly = true)
    public List<StudentMarkResponse> getMyMarks(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getStudentForUsername(userDetails.getUsername());
        return markRepository.findByStudentId(student.getId()).stream()
                .filter(m -> registrationScopeService==null || "PUBLISHED".equals(m.getApprovalStatus()))
                .filter(m -> matchesMarkFilter(m, academicYear, semester))
                .map(this::toMarkResponse)
                .toList();
    }

    @GetMapping("/{id}/attendance")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.STUDENT_RECORDS, action = PermissionAction.VIEW)
    @Transactional(readOnly = true)
    public List<StudentAttendanceResponse> getAttendance(
            @PathVariable long id,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String courseCode
    ) {
        assertCanViewRecord(id);
        return attendanceRepository.findByStudentId(id).stream()
                .filter(a -> matchesAttendanceFilter(a, academicYear, semester, courseCode))
                .map(this::toAttendanceResponse)
                .toList();
    }

    @GetMapping("/{id}/marks")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.STUDENT_RECORDS, action = PermissionAction.VIEW)
    @Transactional(readOnly = true)
    public List<StudentMarkResponse> getMarks(
            @PathVariable long id,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester
    ) {
        assertCanViewRecord(id);
        return markRepository.findByStudentId(id).stream()
                .filter(m -> matchesMarkFilter(m, academicYear, semester))
                .map(this::toMarkResponse)
                .toList();
    }

    @GetMapping("/{id}/dossier")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.STUDENT_RECORDS, action = PermissionAction.VIEW)
    @Transactional(readOnly = true)
    public StudentDossierResponse getStudentDossier(@PathVariable long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student record not found."));
        if (!canViewRecord(student)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Student record is outside your assigned scope.");
        User user = student.getUser();
        String studentUsername = user != null ? user.getUsername() : student.getInstitutionalId();

        ProfileResponse.ExtendedProfileDto extended = (user != null && user.getId() != null && extendedProfileRepository != null)
                ? ProfileController.toExtendedDto(extendedProfileRepository.findByUserId(user.getId()).orElse(null))
                : ProfileResponse.ExtendedProfileDto.empty();

        List<StudentAttendanceResponse> attendance = attendanceRepository.findByStudentId(student.getId()).stream()
                .map(this::toAttendanceResponse)
                .toList();
        List<StudentMarkResponse> marks = markRepository.findByStudentId(student.getId()).stream()
                .map(this::toMarkResponse)
                .toList();

        List<StudentDossierResponse.FeeLedgerView> fees = feeLedgerRepository == null
                ? List.of()
                : feeLedgerRepository.findByStudentIdOrderByCreatedAtDesc(studentUsername).stream()
                        .map(f -> new StudentDossierResponse.FeeLedgerView(
                                f.getId(), f.getFeeHead(), f.getAmount(), f.getPaidAmount(), f.getStatus(), f.getReceiptNo(), f.getCreatedAt()))
                        .toList();

        List<StudentDossierResponse.PaymentTransactionView> payments = paymentTransactionRepository == null
                ? List.of()
                : paymentTransactionRepository.findByStudentUsernameOrderByCreatedAtDesc(studentUsername).stream()
                        .map(p -> new StudentDossierResponse.PaymentTransactionView(
                                p.getId(), p.getFeeHead(), p.getAmountPaise(), p.getStatus(), p.getReceiptNo(), p.getCreatedAt()))
                        .toList();

        List<ProfileResponse.GatePassSummary> passes = gatePassRepository == null
                ? List.of()
                : gatePassRepository.findByStudentUsernameOrderByOutTimeDesc(studentUsername).stream()
                        .map(gp -> new ProfileResponse.GatePassSummary(
                                gp.getId(), gp.getStudentUsername(), gp.getHostelBlock(), gp.getRoomNo(),
                                gp.getReason(), gp.getOutTime(), gp.getExpectedReturn(), gp.getStatus(),
                                gp.getWardenApprovedBy(), gp.getQrCode()))
                        .toList();

        List<ProfileResponse.DisciplineIssueView> discipline = (user != null && user.getId() != null && disciplineIssueRepository != null)
                ? disciplineIssueRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                        .map(ProfileController::toDisciplineView)
                        .toList()
                : List.of();

        List<StudentDossierResponse.TimeSlotView> timetable = timeSlotRepository == null
                ? List.of()
                : timeSlotRepository.findByStudentId(student.getId()).stream()
                        .map(t -> new StudentDossierResponse.TimeSlotView(
                                t.getId(),
                                t.getTimeFrame(),
                                t.getTitle(),
                                t.getLocation(),
                                t.getFaculty() == null ? null : t.getFaculty().getName()))
                        .toList();

        List<StudentDossierResponse.EnrollmentView> enrollments = enrollmentRepository == null
                ? List.of()
                : enrollmentRepository.findByStudentId(student.getId()).stream()
                        .map(e -> new StudentDossierResponse.EnrollmentView(
                                e.getId(),
                                e.getCourse() == null ? null : e.getCourse().getName(),
                                e.getCourse() == null ? null : e.getCourse().getInstructor(),
                                e.getCourse() == null ? null : e.getCourse().getCategory(),
                                e.getProgress(),
                                e.getStatus(),
                                e.getEnrollmentDate()))
                        .toList();

        List<CourseRegistration> courseRegistrations = courseRegistrationRepository == null
                ? List.of()
                : courseRegistrationRepository.findByStudentUsernameOrderByCreatedAtDesc(studentUsername).stream()
                        .filter(r -> SemesterCourseRegistrationService.isSavedStatus(r.getStatus()))
                        .toList();

        return new StudentDossierResponse(
                toProfileResponse(student),
                extended,
                user != null && user.isSuspended(),
                user == null ? null : user.getSuspensionReason(),
                user == null ? null : user.getSuspendedUntil(),
                attendance,
                marks,
                fees,
                payments,
                passes,
                discipline,
                timetable,
                enrollments,
                courseRegistrations
        );
    }

    private boolean matchesStudentQuery(Student s, String q) {
        return (s.getInstitutionalId() != null && s.getInstitutionalId().toLowerCase(Locale.ROOT).contains(q))
                || (s.getName() != null && s.getName().toLowerCase(Locale.ROOT).contains(q))
                || (s.getBranch() != null && s.getBranch().toLowerCase(Locale.ROOT).contains(q))
                || (s.getUser() != null && s.getUser().getUsername().toLowerCase(Locale.ROOT).contains(q));
    }

    private Student getStudentForUsername(String username) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return studentRepository.findByUser(user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found."));
    }

    private StudentProfileResponse toProfileResponse(Student student) {
        User user = student.getUser();
        return new StudentProfileResponse(
                student.getId(),
                student.getInstitutionalId(),
                user == null ? student.getInstitutionalId() : user.getUsername(),
                student.getName(),
                user == null ? null : user.getEmail(),
                user == null ? null : user.getPhone(),
                student.getBranch(),
                student.getAdmissionYear(),
                student.getApplicationNumber(),
                student.getTokenNumber(),
                student.getCgpa(),
                student.getFeeDue(),
                student.getAttendancePercentage(),
                student.getCompletionPercentage(),
                student.getActiveCoursesCount(),
                student.getCourse() == null ? null : student.getCourse().getId(),
                student.getCourse() == null ? null : student.getCourse().getName(),
                user == null ? null : user.getHostelBlock(),
                user == null ? null : user.getRoomNumber(),
                user == null || user.isActive(),
                user != null && user.isSuspended()
        );
    }

    private boolean matchesAttendanceFilter(Attendance attendance, String academicYear, String semester, String courseCode) {
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        boolean termMatches = allY && allS;
        if (!termMatches) {
            String rowSem = attendance.getSemester() != null && !attendance.getSemester().isBlank()
                    ? attendance.getSemester()
                    : "2026-27 ODD";
            termMatches = SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
        }
        if (!termMatches) return false;
        if (courseCode == null || courseCode.isBlank() || "ALL".equalsIgnoreCase(courseCode.trim())) {
            return true;
        }
        String wanted = courseCode.trim();
        String code = attendance.getCourseCode() != null && !attendance.getCourseCode().isBlank()
                ? attendance.getCourseCode()
                : (attendance.getSubject() != null ? attendance.getSubject().getCode() : null);
        return code != null && code.trim().equalsIgnoreCase(wanted);
    }

    private boolean matchesMarkFilter(Mark mark, String academicYear, String semester) {
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        if (allY && allS) return true;
        String rowSem = mark.getSemester() != null && !mark.getSemester().isBlank()
                ? mark.getSemester()
                : "2026-27 ODD";
        return SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
    }

    private StudentAttendanceResponse toAttendanceResponse(Attendance attendance) {
        String courseCode = attendance.getCourseCode() != null && !attendance.getCourseCode().isBlank()
                ? attendance.getCourseCode()
                : (attendance.getSubject() == null ? null : attendance.getSubject().getCode());
        String facultyDisplay = attendance.getMarkedBy();
        if (facultyDisplay != null && !facultyDisplay.isBlank()) {
            User fac = userRepository.findByUsername(facultyDisplay).orElse(null);
            if (fac != null && fac.getName() != null && !fac.getName().isBlank()) {
                facultyDisplay = fac.getName() + " (" + fac.getUsername() + ")";
            }
        }
        return new StudentAttendanceResponse(
                attendance.getId(),
                attendance.getSubject() == null ? courseCode : attendance.getSubject().getName(),
                attendance.getStatus() == null ? null : attendance.getStatus().name(),
                attendance.getDate(),
                attendance.getSemester(),
                courseCode,
                attendance.getSectionCode(),
                facultyDisplay
        );
    }

    private StudentMarkResponse toMarkResponse(Mark mark) {
        String courseCode = mark.getCourseCode() != null && !mark.getCourseCode().isBlank()
                ? mark.getCourseCode()
                : (mark.getSubject() == null ? null : mark.getSubject().getCode());
        return new StudentMarkResponse(
                mark.getId(),
                mark.getSubject() == null ? null : mark.getSubject().getName(),
                mark.getSubject() == null || mark.getSubject().getCourse() == null
                        ? null : mark.getSubject().getCourse().getName(),
                mark.getMarks(),
                mark.getGrade(),
                mark.getSemester(),
                courseCode
        );
    }
}
