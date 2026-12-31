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
import java.util.Arrays;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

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

    @Autowired(required = false)
    private AcademicTermService academicTermService;
    @Autowired(required = false)
    private com.nexus.backend.institution.InstitutionService institutionService;

    @Autowired(required = false)
    private SemesterCourseRegistrationService semesterCourseRegistrationService;

    @Autowired(required = false)
    private CourseSectionRepository sectionRepository;

    @Autowired(required = false)
    private SemesterCourseOfferingRepository offeringRepository;

    @Autowired(required = false)
    private com.nexus.backend.services.LibraryBookRepository libraryBookRepository;

    @Autowired(required = false)
    private com.nexus.backend.workflow.WorkflowService workflowService;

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
        if (semesterCourseRegistrationService != null) {
            semesterCourseRegistrationService.syncOfferingsAndSavedRegistrationsToErp();
        }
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

    @GetMapping("/attendance/faculty-courses")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.ATTENDANCE, action = PermissionAction.VIEW)
    @Transactional
    public List<FacultyCourseSectionView> listFacultyAssignedCourses(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        if (semesterCourseRegistrationService != null) {
            semesterCourseRegistrationService.syncOfferingsAndSavedRegistrationsToErp();
        }
        if (sectionRepository == null) {
            return List.of();
        }
        List<CourseSection> allSections = sectionRepository.findByActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc();
        List<CourseRegistration> allSavedRegs = registrationRepository
                .findByStatusInOrderByCreatedAtDesc(List.copyOf(SemesterCourseRegistrationService.SAVED_STATUSES));
        List<Subject> allSubjects = subjectRepository.findAll();

        return allSections.stream()
                .filter(sec -> SemesterCourseRegistrationService.matchesYearAndSemester(sec.getSemester(), academicYear, semester))
                .filter(sec -> actor.getRole() == Role.ADMIN || isSectionAssignedToFaculty(sec, actor))
                .map(sec -> {
                    long enrolled = allSavedRegs.stream()
                            .filter(r -> sec.getSemester().equalsIgnoreCase(r.getSemester())
                                    && sec.getCourseCode().equalsIgnoreCase(r.getCourseCode())
                                    && sec.getSectionCode().equalsIgnoreCase(
                                            r.getSectionCode() == null || r.getSectionCode().isBlank() ? "S11" : r.getSectionCode()))
                            .count();
                    Long subjectId = allSubjects.stream()
                            .filter(s -> s.getCode() != null && s.getCode().equalsIgnoreCase(sec.getCourseCode()))
                            .map(Subject::getId)
                            .findFirst()
                            .orElse(null);
                    return new FacultyCourseSectionView(
                            sec.getId(),
                            sec.getSemester(),
                            sec.getCourseCode(),
                            sec.getCourseName(),
                            sec.getSectionCode(),
                            sec.getFacultyUsername(),
                            sec.getFacultyName(),
                            sec.getSlotCode(),
                            sec.getDayPattern(),
                            sec.getTimeFrame(),
                            sec.getRoom(),
                            sec.getCapacity(),
                            (int) enrolled,
                            subjectId
                    );
                })
                .toList();
    }

    @GetMapping("/attendance/session")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.ATTENDANCE, action = PermissionAction.VIEW)
    @Transactional
    public AttendanceSessionResponse getAttendanceSession(
            @RequestParam String semester,
            @RequestParam String courseCode,
            @RequestParam(required = false, defaultValue = "S11") String sectionCode,
            @RequestParam(required = false) LocalDate date,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        String normSem = semester.trim().toUpperCase(Locale.ROOT);
        String normCode = courseCode.trim().toUpperCase(Locale.ROOT);
        String normSection = sectionCode == null || sectionCode.isBlank() ? "S11" : sectionCode.trim().toUpperCase(Locale.ROOT);
        LocalDate effectiveDate = date == null ? LocalDate.now() : date;

        CourseSection section = sectionRepository == null ? null : sectionRepository
                .findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(normSem, normCode, normSection)
                .orElse(null);
        if (section != null && actor.getRole() == Role.FACULTY && !isSectionAssignedToFaculty(section, actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Section " + normSection + " of " + normCode + " is assigned to " + section.getFacultyName() + ".");
        }

        Subject subject = resolveOrCreateSubject(normCode, section != null ? section.getCourseName() : normCode);
        List<CourseRegistration> matchingRegs = registrationRepository
                .findByStatusInOrderByCreatedAtDesc(List.copyOf(SemesterCourseRegistrationService.SAVED_STATUSES)).stream()
                .filter(r -> normSem.equalsIgnoreCase(r.getSemester())
                        && normCode.equalsIgnoreCase(r.getCourseCode())
                        && normSection.equalsIgnoreCase(r.getSectionCode() == null || r.getSectionCode().isBlank() ? "S11" : r.getSectionCode()))
                .toList();

        List<Attendance> dateLogs = attendanceRepository.findAll().stream()
                .filter(a -> Objects.equals(a.getDate(), effectiveDate))
                .filter(a -> a.getCourseCode() != null
                        ? a.getCourseCode().equalsIgnoreCase(normCode)
                        : (subject != null && a.getSubject() != null && Objects.equals(a.getSubject().getId(), subject.getId())))
                .filter(a -> a.getSemester() == null || normSem.equalsIgnoreCase(a.getSemester()))
                .filter(a -> a.getSectionCode() == null || normSection.equalsIgnoreCase(a.getSectionCode()))
                .toList();
        Map<String, Attendance> logByStudentId = dateLogs.stream()
                .filter(a -> a.getStudent() != null && a.getStudent().getInstitutionalId() != null)
                .collect(Collectors.toMap(
                        a -> a.getStudent().getInstitutionalId().toUpperCase(Locale.ROOT),
                        a -> a,
                        (a, b) -> b
                ));

        List<SessionStudentAttendanceRow> studentRows = new ArrayList<>();
        for (CourseRegistration reg : matchingRegs) {
            Student st = studentRepository.findByInstitutionalId(reg.getStudentUsername())
                    .or(() -> userRepository.findByUsername(reg.getStudentUsername()).flatMap(studentRepository::findByUser))
                    .orElse(null);
            String instId = st != null ? st.getInstitutionalId() : reg.getStudentUsername();
            Attendance existing = logByStudentId.get(instId.toUpperCase(Locale.ROOT));
            studentRows.add(new SessionStudentAttendanceRow(
                    instId,
                    st != null ? st.getName() : reg.getStudentUsername(),
                    st != null ? st.getBranch() : "",
                    st != null && st.getAttendancePercentage() != null ? st.getAttendancePercentage() : 100,
                    existing != null && existing.getStatus() != null ? existing.getStatus().name() : null
            ));
        }

        return new AttendanceSessionResponse(
                normSem,
                normCode,
                section != null ? section.getCourseName() : (matchingRegs.isEmpty() ? normCode : matchingRegs.get(0).getCourseName()),
                normSection,
                section != null ? section.getFacultyUsername() : actor.getUsername(),
                section != null ? section.getFacultyName() : actor.getName(),
                section != null ? section.getSlotCode() : null,
                section != null ? section.getDayPattern() : null,
                section != null ? section.getTimeFrame() : null,
                section != null ? section.getRoom() : null,
                effectiveDate,
                subject != null ? subject.getId() : null,
                !dateLogs.isEmpty(),
                studentRows
        );
    }

    private void assertManagedEnrollment(User actor, Student student, String sem, String code, String section,
                                         AcademicTerm.State... states) {
        if(academicTermService==null) return;
        if(sem==null || code==null || student==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Academic term, course and student are required.");
        var term=academicTermService.require(sem);
        if(!Arrays.asList(states).contains(term.getState()))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"This academic operation is not open for the term.");
        boolean enrolled=registrationRepository.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(
            student.getInstitutionalId(),sem).stream().anyMatch(r->
             SemesterCourseRegistrationService.isSavedStatus(r.getStatus()) && code.equalsIgnoreCase(r.getCourseCode()) &&
             (section==null || section.equalsIgnoreCase(r.getSectionCode())) &&
             (actor.getRole()==Role.ADMIN || actor.getRole()==Role.FACULTY && actor.getUsername().equalsIgnoreCase(r.getFacultyUsername())));
        if(!enrolled) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Student is not enrolled in your allocated course section.");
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

        String sem = request.semester() == null || request.semester().isBlank() ? null : request.semester().trim().toUpperCase(Locale.ROOT);
        String cCode = request.courseCode() == null || request.courseCode().isBlank() ? null : request.courseCode().trim().toUpperCase(Locale.ROOT);
        String secCode = request.sectionCode() == null || request.sectionCode().isBlank() ? null : request.sectionCode().trim().toUpperCase(Locale.ROOT);

        assertManagedEnrollment(actor,student,sem,cCode,secCode,AcademicTerm.State.CLASSES_ACTIVE);
        if (cCode != null && sem != null && secCode != null && sectionRepository != null && actor.getRole() == Role.FACULTY) {
            CourseSection sec = sectionRepository
                    .findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(sem, cCode, secCode)
                    .orElse(null);
            if (sec != null && !isSectionAssignedToFaculty(sec, actor)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You are not assigned to take attendance for " + cCode + " Section " + secCode + ".");
            }
        }

        Subject subject = request.subjectId() != null
                ? subjectRepository.findById(request.subjectId()).orElse(null)
                : (cCode != null ? resolveOrCreateSubject(cCode, cCode) : null);
        LocalDate targetDate = request.date() == null ? LocalDate.now() : request.date();
        AttendanceStatus targetStatus = request.status() == null ? AttendanceStatus.PRESENT : request.status();

        Attendance existing = attendanceRepository.findByStudentId(student.getId()).stream()
                .filter(a -> Objects.equals(a.getDate(), targetDate))
                .filter(a -> (cCode != null && cCode.equalsIgnoreCase(a.getCourseCode()))
                        || (subject != null && a.getSubject() != null && Objects.equals(a.getSubject().getId(), subject.getId()))
                        || (cCode == null && subject == null && a.getSubject() == null && a.getCourseCode() == null))
                .filter(a -> sem == null || a.getSemester() == null || sem.equalsIgnoreCase(a.getSemester()))
                .filter(a -> secCode == null || a.getSectionCode() == null || secCode.equalsIgnoreCase(a.getSectionCode()))
                .findFirst()
                .orElse(null);

        Attendance saved;
        if (existing != null) {
            existing.setStatus(targetStatus);
            existing.setSubject(subject != null ? subject : existing.getSubject());
            if (sem != null) existing.setSemester(sem);
            if (cCode != null) existing.setCourseCode(cCode);
            if (secCode != null) existing.setSectionCode(secCode);
            existing.setMarkedBy(actor.getUsername());
            saved = attendanceRepository.save(existing);
        } else {
            saved = attendanceRepository.save(Attendance.builder()
                    .student(student)
                    .subject(subject)
                    .semester(sem)
                    .courseCode(cCode != null ? cCode : (subject != null ? subject.getCode() : null))
                    .sectionCode(secCode)
                    .markedBy(actor.getUsername())
                    .date(targetDate)
                    .status(targetStatus)
                    .build());
        }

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
        if(academicTermService!=null){
            var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            var actor=userRepository.findByUsername(auth.getName()).orElseThrow();
            assertManagedEnrollment(actor,attendance.getStudent(),attendance.getSemester(),attendance.getCourseCode(),attendance.getSectionCode(),AcademicTerm.State.CLASSES_ACTIVE);
            if(request.date()!=null && !request.date().equals(attendance.getDate()) ||
               request.subjectId()!=null && (attendance.getSubject()==null || !request.subjectId().equals(attendance.getSubject().getId())))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Attendance identity cannot be changed.");
        }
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
        User actor = getCurrentUser(userDetails);
        CondonationRequest saved = condonationRepository.save(CondonationRequest.builder()
                .studentUsername(userDetails.getUsername())
                .courseCode(request.courseCode())
                .attendancePct(request.attendancePct() == null ? 0.0 : request.attendancePct())
                .reason(request.reason())
                .proofUrl(request.proofUrl())
                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build());
        if (workflowService != null) {
            try {
                workflowService.startWorkflow(
                        com.nexus.backend.workflow.WorkflowType.W3_ATTENDANCE_CONDONATION,
                        "CondonationRequest",
                        String.valueOf(saved.getId()),
                        actor,
                        "{\"courseCode\":\"" + (request.courseCode() == null ? "" : request.courseCode()) + "\"}",
                        request.reason()
                );
            } catch (Exception ignored) {}
        }
        return saved;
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
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        DataScope scope = permissionService.resolveModuleScope(actor, ErpModule.EXAMINATION);
        String effectiveDept = departmentScopeGuard.resolveEffectiveDepartment(actor, departmentId, scope);
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());

        if(!permissionService.hasPermission(actor,ErpModule.EXAMINATION,PermissionAction.VIEW))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Examination view permission required.");
        return markRepository.findAll().stream()
                .filter(m -> academicTermService==null || actor.getRole()!=Role.STUDENT || "PUBLISHED".equals(m.getApprovalStatus()))
                .filter(m -> academicTermService==null || actor.getRole()!=Role.FACULTY || m.getStudent()!=null&&semesterCourseRegistrationService.canReadStudent(actor,m.getStudent()))
                .filter(m -> actor.getRole() != Role.STUDENT
                        || (m.getStudent() != null && actor.getUsername().equals(m.getStudent().getInstitutionalId())))
                .filter(m -> effectiveDept == null || actor.getRole() == Role.STUDENT
                        || (m.getStudent() != null && effectiveDept.equalsIgnoreCase(m.getStudent().getBranch())))
                .filter(m -> {
                    if (allY && allS) return true;
                    String rowSem = m.getSemester() != null && !m.getSemester().isBlank() ? m.getSemester() : "2026-27 ODD";
                    return SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
                })
                .map(m -> new MarkView(
                        m.getId(),
                        m.getStudent() == null ? "—" : m.getStudent().getInstitutionalId(),
                        m.getStudent() == null ? "—" : m.getStudent().getName(),
                        m.getSubject() == null ? "General" : m.getSubject().getName(),
                        m.getMarks(),
                        m.getGrade(),
                        m.getApprovalStatus() == null ? "DRAFT" : m.getApprovalStatus(),
                        m.getEnteredBy(),
                        m.getVerifiedBy(),
                        m.getSemester(),
                        m.getCourseCode() != null ? m.getCourseCode() : (m.getSubject() == null ? null : m.getSubject().getCode())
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
        String sem = request.semester() == null || request.semester().isBlank() ? "2026-27 ODD" : request.semester().trim().toUpperCase(Locale.ROOT);
        String cCode = request.courseCode() != null && !request.courseCode().isBlank()
                ? request.courseCode().trim().toUpperCase(Locale.ROOT)
                : (subject == null ? null : subject.getCode());

        if(request.marks()<0 || request.marks()>100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Marks must be 0–100.");
        assertManagedEnrollment(actor,student,sem,cCode,null,AcademicTerm.State.EXAMINATION_ACTIVE);
        if(academicTermService!=null && markRepository.findByStudentId(student.getId()).stream()
            .anyMatch(m->sem.equalsIgnoreCase(m.getSemester())&&cCode.equalsIgnoreCase(m.getCourseCode())))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Mark already exists; edit the draft instead.");
        Mark saved = markRepository.save(Mark.builder()
                .student(student)
                .subject(subject)
                .semester(sem)
                .courseCode(cCode)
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
        if(academicTermService!=null){
            var actor=getCurrentUser(userDetails);
            assertManagedEnrollment(actor,mark.getStudent(),mark.getSemester(),mark.getCourseCode(),null,AcademicTerm.State.EXAMINATION_ACTIVE);
            if(!"DRAFT".equals(mark.getApprovalStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Verified marks are frozen.");
            if(request.marks()<0||request.marks()>100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Marks must be 0–100.");
            if(request.subjectId()!=null && (mark.getSubject()==null || !request.subjectId().equals(mark.getSubject().getId())))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mark identity cannot be changed.");
        }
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
        if(academicTermService!=null) {
            var mark=markRepository.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
            var auth=org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            var actor=userRepository.findByUsername(auth.getName()).orElseThrow();
            assertManagedEnrollment(actor,mark.getStudent(),mark.getSemester(),mark.getCourseCode(),null,AcademicTerm.State.EXAMINATION_ACTIVE);
            if(!"DRAFT".equals(mark.getApprovalStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Verified and published marks cannot be deleted.");
        }
        markRepository.deleteById(id);
    }

    @PostMapping("/marks/upload")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.EXAMINATION, action = PermissionAction.UPLOAD)
    @Transactional
    public MarksUploadSummary uploadMarksCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "subjectId", required = false) Long subjectId,
            @RequestParam(value = "semester", required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        Subject subject = subjectId == null ? null : subjectRepository.findById(subjectId).orElse(null);
        String sem = semester == null || semester.isBlank() ? "2026-27 ODD" : semester.trim().toUpperCase(Locale.ROOT);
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
                if(academicTermService!=null){
                    try {
                        assertManagedEnrollment(actor,student,sem,subject==null?null:subject.getCode(),null,AcademicTerm.State.EXAMINATION_ACTIVE);
                        if(markRepository.findByStudentId(student.getId()).stream().anyMatch(m->sem.equalsIgnoreCase(m.getSemester())&&subject.getCode().equalsIgnoreCase(m.getCourseCode()))) {skipped.add(line);continue;}
                    }catch(ResponseStatusException ex){skipped.add(line);continue;}
                }
                markRepository.save(Mark.builder()
                        .student(student)
                        .subject(subject)
                        .semester(sem)
                        .courseCode(subject == null ? null : subject.getCode())
                        .marks(score)
                        .grade(computeGrade(score))
                        .approvalStatus(academicTermService==null?"PUBLISHED":"DRAFT")
                        .enteredBy(actor.getUsername())
                        .verifiedBy(academicTermService==null?actor.getUsername():null)
                        .build());
                imported++;
            }
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to parse CSV file: " + ex.getMessage());
        }
        return new MarksUploadSummary(imported, skipped.size(), skipped);
    }

    private void assertResultAuthority(User actor,Mark mark) {
        if(actor.isSuspended()||!actor.isActive())throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        sodService.assertPeriodOpen(ErpModule.EXAMINATION,"CURRENT");
        boolean assignedExaminer=actor.getRole()!=Role.ADMIN&&institutionService!=null&&mark.getStudent()!=null&&institutionService.managesExamDepartment(actor,mark.getStudent().getBranch());
        if(!assignedExaminer&&!permissionService.hasPermission(actor,ErpModule.EXAMINATION,PermissionAction.APPROVE))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Exam approval permission required.");
        if(assignedExaminer){if(academicTermService.require(mark.getSemester()).getState()!=AcademicTerm.State.RESULT_PROCESSING)throw new ResponseStatusException(HttpStatus.CONFLICT,"Result processing closed.");}
        else assertManagedEnrollment(actor,mark.getStudent(),mark.getSemester(),mark.getCourseCode(),null,AcademicTerm.State.RESULT_PROCESSING);
    }

    @PostMapping("/marks/{id}/verify")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public Mark verifyMarks(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        User actor = getCurrentUser(userDetails);
        sodService.assertPeriodOpen(ErpModule.EXAMINATION, "CURRENT");
        Mark mark = markRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mark record not found."));
        if(academicTermService!=null){
            assertResultAuthority(actor,mark);
            if(!"DRAFT".equals(mark.getApprovalStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Only draft marks can be verified.");
            sodService.assertNotSelfApproval(mark.getEnteredBy(),actor.getUsername(),"marks verification");
        }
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
    @Transactional
    public Mark publishMarks(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Mark mark = markRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mark record not found."));
        if(academicTermService!=null){
            var actor=getCurrentUser(userDetails);
            assertResultAuthority(actor,mark);
            if(!"VERIFIED".equals(mark.getApprovalStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Verify marks before publishing.");
        }
        mark.setApprovalStatus("PUBLISHED");
        Mark saved = markRepository.save(mark);
        if (mark.getStudent() != null) {
            try {
                double newCgpa = buildCgpaSummary(mark.getStudent(), null, null).cgpa();
                mark.getStudent().setCgpa(newCgpa);
                studentRepository.save(mark.getStudent());
            } catch (Exception ignored) {}
        }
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
        User currentUser = getCurrentUser(userDetails);
        Student student = studentRepository.findByUser(currentUser)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found."));
        double actualLibraryFine = 0.0;
        if (libraryBookRepository != null) {
            actualLibraryFine = libraryBookRepository.findAll().stream()
                    .filter(b -> currentUser.getUsername().equalsIgnoreCase(b.getIssuedToUsername())
                            || (student.getInstitutionalId() != null && student.getInstitutionalId().equalsIgnoreCase(b.getIssuedToUsername())))
                    .mapToDouble(b -> b.getFineAmount() == null ? 0.0 : b.getFineAmount())
                    .sum();
        }
        HallTicketResponse base = evaluateHallTicket(student, Math.max(libraryFine, actualLibraryFine));
        List<String> finalBlockers = new ArrayList<>(base.blockers());

        if (currentUser.isSuspended()) {
            finalBlockers.add("Account suspended (" + (currentUser.getSuspensionReason() == null ? "Disciplinary hold" : currentUser.getSuspensionReason()) + ")");
        }
        int attendance = student.getAttendancePercentage() == null ? 0 : student.getAttendancePercentage();
        if (attendance >= 65 && attendance < 75) {
            boolean hasApprovedCondonation = condonationRepository.findByStudentUsernameOrderByCreatedAtDesc(currentUser.getUsername())
                    .stream()
                    .anyMatch(c -> "APPROVED".equalsIgnoreCase(c.getStatus()));
            if (hasApprovedCondonation) {
                finalBlockers.removeIf(b -> b.toLowerCase(Locale.ROOT).startsWith("attendance below 75%"));
            }
        }
        boolean eligible = finalBlockers.isEmpty();
        String qrHash = eligible ? sha256(student.getInstitutionalId() + "|EXAM-ELIGIBLE") : null;
        return new HallTicketResponse(base.studentId(), base.studentName(), eligible, qrHash, finalBlockers);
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

    @GetMapping("/cgpa-summary")
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'ADMIN')")
    @Transactional(readOnly = true)
    public CgpaSummaryResponse getCgpaSummary(
            @RequestParam(required = false) String studentInstitutionalId,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        Student student = resolveStudentForCgpa(actor, studentInstitutionalId);
        return buildCgpaSummary(student, academicYear, semester);
    }

    private Student resolveStudentForCgpa(User actor, String studentInstitutionalId) {
        if (actor.getRole() == Role.STUDENT) {
            Student own = studentRepository.findByUser(actor)
                    .or(() -> studentRepository.findByInstitutionalId(actor.getUsername()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found."));
            if (studentInstitutionalId != null && !studentInstitutionalId.isBlank()
                    && !studentInstitutionalId.trim().equalsIgnoreCase(own.getInstitutionalId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Students may only inspect their own CGPA record.");
            }
            return own;
        }
        if (studentInstitutionalId == null || studentInstitutionalId.isBlank()) {
            return studentRepository.findByUser(actor)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "studentInstitutionalId is required."));
        }
        String key = studentInstitutionalId.trim();
        return studentRepository.findByInstitutionalId(key)
                .or(() -> userRepository.findByUsername(key).flatMap(studentRepository::findByUser))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + key));
    }

    public CgpaSummaryResponse buildCgpaSummary(Student student, String academicYear, String semester) {
        String studentUsername = student.getUser() != null && student.getUser().getUsername() != null
                ? student.getUser().getUsername()
                : student.getInstitutionalId();

        List<CourseRegistration> registrations = registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(studentUsername);
        if (registrations.isEmpty() && student.getInstitutionalId() != null
                && !student.getInstitutionalId().equalsIgnoreCase(studentUsername)) {
            registrations = registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(student.getInstitutionalId());
        }

        List<CourseRegistration> activeRegs = registrations.stream()
                .filter(r -> academicTermService==null ? r.getStatus()==null||!"REJECTED".equalsIgnoreCase(r.getStatus().trim()) : SemesterCourseRegistrationService.isSavedStatus(r.getStatus()))
                .filter(r -> matchesCgpaSemesterFilter(r.getSemester(), academicYear, semester))
                .toList();

        Map<String, CourseRegistration> regByCodeAndSem = new LinkedHashMap<>();
        Map<String, CourseRegistration> regByCode = new LinkedHashMap<>();
        for (CourseRegistration reg : activeRegs) {
            if (reg.getCourseCode() == null) continue;
            String codeKey = reg.getCourseCode().trim().toUpperCase(Locale.ROOT);
            String semKey = (reg.getSemester() == null ? "2026-27 ODD" : reg.getSemester().trim()).toUpperCase(Locale.ROOT);
            regByCodeAndSem.putIfAbsent(codeKey + "|" + semKey, reg);
            regByCode.putIfAbsent(codeKey, reg);
        }

        Map<String, SemesterCourseOffering> offeringByCode = new LinkedHashMap<>();
        if (offeringRepository != null) {
            for (SemesterCourseOffering off : offeringRepository.findAll()) {
                if (off.getCourseCode() != null) {
                    offeringByCode.putIfAbsent(off.getCourseCode().trim().toUpperCase(Locale.ROOT), off);
                }
            }
        }

        List<Mark> filteredMarks = markRepository.findByStudentId(student.getId()).stream()
                .filter(m -> academicTermService==null || "PUBLISHED".equals(m.getApprovalStatus()))
                .filter(m -> {
                    String rowSem = m.getSemester() != null && !m.getSemester().isBlank() ? m.getSemester() : "2026-27 ODD";
                    return matchesCgpaSemesterFilter(rowSem, academicYear, semester);
                })
                .toList();

        List<CgpaCourseRow> rows = new ArrayList<>();
        Set<String> declaredCodeAndSem = new LinkedHashSet<>();
        Set<String> declaredCodes = new LinkedHashSet<>();
        double resultDeclaredCredits = 0.0;
        double obtainedCredits = 0.0;
        double cumulative = 0.0;
        double unregisteredDeclaredCredits = 0.0;

        int idx = 1;
        for (Mark m : filteredMarks) {
            if ("AWAITING".equalsIgnoreCase(m.getApprovalStatus()) || m.getMarks() == null) {
                continue;
            }
            Subject sub = m.getSubject();
            String code = m.getCourseCode() != null && !m.getCourseCode().isBlank()
                    ? m.getCourseCode().trim()
                    : (sub != null && sub.getCode() != null && !sub.getCode().isBlank()
                    ? sub.getCode().trim()
                    : (sub != null && sub.getId() != null ? "SUB-" + sub.getId() : "COURSE-" + idx));
            String rowSem = m.getSemester() != null && !m.getSemester().isBlank() ? m.getSemester().trim() : "2026-27 ODD";
            String codeUpper = code.toUpperCase(Locale.ROOT);
            String pairKey = codeUpper + "|" + rowSem.toUpperCase(Locale.ROOT);

            CourseRegistration matchingReg = regByCodeAndSem.getOrDefault(pairKey, regByCode.get(codeUpper));
            SemesterCourseOffering matchingOff = offeringByCode.get(codeUpper);

            String courseName = sub != null && sub.getName() != null && !sub.getName().isBlank()
                    ? sub.getName()
                    : (matchingReg != null && matchingReg.getCourseName() != null ? matchingReg.getCourseName()
                    : (matchingOff != null ? matchingOff.getCourseName() : code));

            double credits;
            if (sub != null && sub.getCredit() != null) {
                credits = sub.getCredit().doubleValue();
            } else if (matchingReg != null) {
                credits = matchingReg.getCredits();
            } else if (matchingOff != null) {
                credits = matchingOff.getCredits();
            } else {
                credits = 3.0;
            }

            String grade = m.getGrade() != null && !m.getGrade().isBlank()
                    ? m.getGrade().trim().toUpperCase(Locale.ROOT)
                    : computeGrade(m.getMarks());
            double gradePoint = computeGradePoint(grade, m.getMarks());
            String promotion = isPassingGrade(grade, m.getMarks()) ? "P" : "F";
            String regAcademicYear = SemesterCourseRegistrationService.parseAcademicYear(rowSem);
            String regSem = SemesterCourseRegistrationService.parseSemesterTerm(rowSem);

            declaredCodeAndSem.add(pairKey);
            declaredCodes.add(codeUpper);

            resultDeclaredCredits += credits;
            if ("P".equals(promotion)) {
                obtainedCredits += credits;
            }
            cumulative += gradePoint * credits;
            if (!regByCodeAndSem.containsKey(pairKey) && !regByCode.containsKey(codeUpper)) {
                unregisteredDeclaredCredits += credits;
            }

            rows.add(new CgpaCourseRow(
                    idx++,
                    student.getInstitutionalId(),
                    student.getName(),
                    code,
                    courseName,
                    grade,
                    gradePoint,
                    credits,
                    promotion,
                    regAcademicYear,
                    regSem,
                    m.getApprovalStatus() == null ? "PUBLISHED" : m.getApprovalStatus()
            ));
        }

        double registeredCredits = unregisteredDeclaredCredits;
        double resultAwaitingCredits = 0.0;
        List<String> resultNotYetDeclared = new ArrayList<>();
        Set<String> seenRegs = new LinkedHashSet<>();

        for (CourseRegistration reg : activeRegs) {
            if (reg.getCourseCode() == null) continue;
            String codeUpper = reg.getCourseCode().trim().toUpperCase(Locale.ROOT);
            String semKey = (reg.getSemester() == null ? "2026-27 ODD" : reg.getSemester().trim()).toUpperCase(Locale.ROOT);
            String pairKey = codeUpper + "|" + semKey;
            if (!seenRegs.add(pairKey)) continue;

            double regCredits = Math.max(0, reg.getCredits());
            registeredCredits += regCredits;
            boolean declared = declaredCodeAndSem.contains(pairKey) || declaredCodes.contains(codeUpper);
            if (!declared) {
                resultNotYetDeclared.add(reg.getCourseCode().trim());
                resultAwaitingCredits += regCredits;
            }
        }

        double cgpa = resultDeclaredCredits > 0.0
                ? round2(cumulative / resultDeclaredCredits)
                : (student.getCgpa() != null ? round2(student.getCgpa()) : 0.0);

        return new CgpaSummaryResponse(
                student.getInstitutionalId(),
                student.getName(),
                round2(registeredCredits),
                round2(resultDeclaredCredits),
                round2(obtainedCredits),
                round2(resultAwaitingCredits),
                round2(cumulative),
                cgpa,
                resultNotYetDeclared,
                "Degree Requirements Not Defined by COE, Contact COE",
                rows.size(),
                rows
        );
    }

    private boolean matchesCgpaSemesterFilter(String rowSem, String academicYear, String semester) {
        boolean allYears = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allSems = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        if (allYears && allSems) {
            return true;
        }
        String effective = rowSem != null && !rowSem.isBlank() ? rowSem : "2026-27 ODD";
        return SemesterCourseRegistrationService.matchesYearAndSemester(effective, academicYear, semester);
    }

    private double computeGradePoint(String grade, Integer marks) {
        if (grade != null) {
            switch (grade.trim().toUpperCase(Locale.ROOT)) {
                case "O": return 10.0;
                case "A+": return 9.0;
                case "A": return 8.0;
                case "B+": return 7.0;
                case "B": return 6.0;
                case "C": return 5.0;
                case "P":
                case "PASS":
                    if (marks != null) {
                        if (marks >= 90) return 10.0;
                        if (marks >= 80) return 9.0;
                        if (marks >= 70) return 8.0;
                        if (marks >= 60) return 7.0;
                        if (marks >= 50) return 6.0;
                        if (marks >= 40) return 5.0;
                    }
                    return 4.0;
                case "F":
                case "FAIL":
                case "AB":
                    return 0.0;
                default:
                    break;
            }
        }
        if (marks != null) {
            return switch (computeGrade(marks)) {
                case "O" -> 10.0;
                case "A+" -> 9.0;
                case "A" -> 8.0;
                case "B+" -> 7.0;
                case "B" -> 6.0;
                case "C" -> 5.0;
                default -> 0.0;
            };
        }
        return 0.0;
    }

    private boolean isPassingGrade(String grade, Integer marks) {
        if (grade != null) {
            String g = grade.trim().toUpperCase(Locale.ROOT);
            if ("F".equals(g) || "FAIL".equals(g) || "AB".equals(g)) {
                return false;
            }
            if ("P".equals(g) || "PASS".equals(g)) {
                return true;
            }
        }
        return marks == null || marks >= 40;
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    @PostMapping("/lms/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public LmsSubmission submitAssignment(
            @RequestBody LmsSubmitRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if(academicTermService!=null)throw new ResponseStatusException(HttpStatus.GONE,"Use the scoped assignment workspace.");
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
        if(academicTermService!=null)throw new ResponseStatusException(HttpStatus.GONE,"Use the scoped assignment workflow.");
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

    private boolean isSectionAssignedToFaculty(CourseSection sec, User actor) {
        if (sec == null || actor == null) return false;
        if (sec.getFacultyUsername() != null && sec.getFacultyUsername().equalsIgnoreCase(actor.getUsername())) {
            return true;
        }
        return sec.getFacultyUsername() == null
                && sec.getFacultyName() != null
                && actor.getName() != null
                && sec.getFacultyName().equalsIgnoreCase(actor.getName());
    }

    private Subject resolveOrCreateSubject(String courseCode, String courseName) {
        if (courseCode == null) return null;
        Subject found = subjectRepository.findAll().stream()
                .filter(s -> courseCode.equalsIgnoreCase(s.getCode()) || courseName.equalsIgnoreCase(s.getName()))
                .findFirst()
                .orElse(null);
        if (found != null) return found;
        if (semesterCourseRegistrationService != null) {
            Course synced = semesterCourseRegistrationService.ensureCourseAndSubject(
                    courseCode, courseName, 3, "Core", "Faculty", "Campus");
            if (synced != null) {
                return subjectRepository.findByCourseId(synced.getId()).stream().findFirst().orElse(null);
            }
        }
        return null;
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

    public record AttendanceEntryRequest(
            String studentInstitutionalId,
            Long subjectId,
            LocalDate date,
            AttendanceStatus status,
            String semester,
            String courseCode,
            String sectionCode
    ) {}
    public record FacultyCourseSectionView(
            Long sectionId,
            String semester,
            String courseCode,
            String courseName,
            String sectionCode,
            String facultyUsername,
            String facultyName,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            int capacity,
            int enrolledStudentCount,
            Long subjectId
    ) {}
    public record SessionStudentAttendanceRow(
            String institutionalId,
            String studentName,
            String branch,
            int overallAttendancePercentage,
            String statusForDate
    ) {}
    public record AttendanceSessionResponse(
            String semester,
            String courseCode,
            String courseName,
            String sectionCode,
            String facultyUsername,
            String facultyName,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            LocalDate date,
            Long subjectId,
            boolean alreadyMarkedForDate,
            List<SessionStudentAttendanceRow> students
    ) {}
    public record RosterStudentView(String institutionalId, String name, String branch, int attendancePercentage) {}
    public record MarkView(
            Long id,
            String studentId,
            String studentName,
            String subjectName,
            Integer marks,
            String grade,
            String approvalStatus,
            String enteredBy,
            String verifiedBy,
            String semester,
            String courseCode
    ) {}
    public record MarksUploadSummary(int imported, int skippedCount, List<String> skippedRows) {}
    public record CondonationSubmitRequest(String courseCode, Double attendancePct, String reason, String proofUrl) {}
    public record MarkEntryRequest(String studentInstitutionalId, Long subjectId, int marks, String semester, String courseCode) {}
    public record HallTicketResponse(String studentId, String studentName, boolean eligible, String qrHash, List<String> blockers) {}
    public record CgpaCourseRow(
            int rowNumber,
            String universityId,
            String studentName,
            String courseCode,
            String courseName,
            String grade,
            double gradePoint,
            double credits,
            String promotion,
            String regAcademicYear,
            String regSem,
            String approvalStatus
    ) {}
    public record CgpaSummaryResponse(
            String universityId,
            String studentName,
            double registeredCredits,
            double resultDeclaredCredits,
            double obtainedCredits,
            double resultAwaitingCredits,
            double cumulative,
            double cgpa,
            List<String> resultNotYetDeclared,
            String degreeAttainmentRequirements,
            int totalItems,
            List<CgpaCourseRow> rows
    ) {}
    public record CourseRegistrationRequest(String semester, String courseCode, int credits) {}
    public record LmsSubmitRequest(Long assignmentId, String submissionUrl) {}
    public record LmsGradeRequest(Double score) {}
}
