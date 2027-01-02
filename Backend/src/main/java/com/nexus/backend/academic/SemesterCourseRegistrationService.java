package com.nexus.backend.academic;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.*;

@Service
public class SemesterCourseRegistrationService {

    public static final int MAX_SEMESTER_CREDITS = 24;
    public static final String DEFAULT_MODE = "Regular Course Registration";
    public static final List<String> AVAILABLE_SEMESTERS = List.of(
            "2026-27 ODD",
            "2026-27 EVEN",
            "2027-28 ODD",
            "2027-28 EVEN"
    );
    public static final List<String> AVAILABLE_ACADEMIC_YEARS = List.of(
            "2026-2027",
            "2027-2028",
            "2025-2026"
    );
    public static final List<String> AVAILABLE_SEMESTER_TERMS = List.of(
            "Odd Sem",
            "Even Sem",
            "Summer Term"
    );
    public static final Set<String> SAVED_STATUSES = Set.of("SAVED", "CONFIRMED");
    public static final List<String> REGISTRATION_MODES = List.of(
            "Regular Course Registration",
            "Betterment Course Registration",
            "Fail/ReCourse Registration",
            "Detain Course Registration",
            "Certificate Course Registration"
    );
    private static final List<SlotDefinition> TIMETABLE_SLOTS = List.of(
            new SlotDefinition("A1", "09:00 - 10:00", "MON,WED,FRI"),
            new SlotDefinition("B1", "10:00 - 11:00", "MON,WED,FRI"),
            new SlotDefinition("C1", "11:15 - 12:15", "MON,WED,FRI"),
            new SlotDefinition("D1", "12:15 - 13:15", "TUE,THU,SAT"),
            new SlotDefinition("E1", "14:00 - 15:00", "TUE,THU,SAT"),
            new SlotDefinition("F1", "15:00 - 16:00", "TUE,THU,SAT"),
            new SlotDefinition("G1", "16:00 - 17:00", "MON,THU")
    );

    private final SemesterCourseOfferingRepository offeringRepository;
    private final SemesterRegistrationAccessRepository accessRepository;
    private final CourseRegistrationRepository registrationRepository;
    private final FeeLedgerRepository feeLedgerRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final TimeSlotRepository timeSlotRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    @Autowired(required = false)
    private AcademicTermService termService;
    @Autowired(required = false)
    private com.nexus.backend.institution.InstitutionService institutionService;

    @Autowired(required = false)
    private com.nexus.backend.repository.DutyTagAssignmentRepository dutyTagRepository;

    @Autowired(required = false)
    private com.nexus.backend.service.ErpNotificationService notificationService;

    @org.springframework.beans.factory.annotation.Value("${app.seed-demo-data:false}")
    private boolean demoMode = true; // standalone unit tests retain their explicit sample fixture

    @Autowired(required = false)
    private EnrollmentRepository enrollmentRepository;

    @Autowired(required = false)
    private CourseRepository courseRepository;

    @Autowired(required = false)
    private CourseSectionRepository sectionRepository;

    @Autowired
    public SemesterCourseRegistrationService(
            SemesterCourseOfferingRepository offeringRepository,
            SemesterRegistrationAccessRepository accessRepository,
            CourseRegistrationRepository registrationRepository,
            FeeLedgerRepository feeLedgerRepository,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            TimeSlotRepository timeSlotRepository,
            UserRepository userRepository,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.offeringRepository = offeringRepository;
        this.accessRepository = accessRepository;
        this.registrationRepository = registrationRepository;
        this.feeLedgerRepository = feeLedgerRepository;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.timeSlotRepository = timeSlotRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    @Transactional
    public void ensureDefaultOfferings() {
        if (!demoMode || termService != null || offeringRepository.count() > 0) {
            return;
        }
        List<SemesterCourseOffering> defaults = List.of(
                offering("2026-27 ODD", "Regular Course Registration", "24CS3101", "Compiler Design", 4, "3-0-2", "Computer Science", "A1", "MON,WED,FRI", "09:00 - 10:00", "C-301", "Dr. Aravind Rao"),
                offering("2026-27 ODD", "Regular Course Registration", "24CS3102", "Distributed Systems", 4, "3-1-0", "Computer Science", "B1", "MON,WED,FRI", "10:00 - 11:00", "C-304", "Prof. Meenakshi Nair"),
                offering("2026-27 ODD", "Regular Course Registration", "24AD3105", "Deep Learning Architectures", 3, "3-0-0", "Artificial Intelligence & Data Science", "C1", "MON,WED,FRI", "11:15 - 12:15", "R-202", "Dr. Karthikeya Verma"),
                offering("2026-27 ODD", "Regular Course Registration", "24CS3104", "Cloud Native Microservices", 3, "2-0-2", "Computer Science", "D1", "TUE,THU,SAT", "12:15 - 13:15", "C-405", "Prof. Divya Krishnan"),
                offering("2026-27 ODD", "Regular Course Registration", "24IO3102", "Embedded IoT Systems", 4, "3-0-2", "Internet of Things (IoT)", "E1", "TUE,THU,SAT", "14:00 - 15:00", "L-108", "Dr. Siddharth Menon"),
                offering("2026-27 ODD", "Regular Course Registration", "24CS3106", "Software Engineering & DevOps", 3, "3-0-0", "All Departments", "F1", "TUE,THU,SAT", "15:00 - 16:00", "C-208", "Prof. Anjali Deshmukh"),
                offering("2026-27 ODD", "Betterment Course Registration", "23EC1203", "Basic Electrical & Electronic Circuits", 3, "3-0-0", "All Departments", "G1", "MON,THU", "16:00 - 17:00", "E-102", "Prof. Suresh Babu"),
                offering("2026-27 ODD", "Betterment Course Registration", "24CS2202", "Computer Networks", 4, "3-0-2", "Computer Science", "F1", "TUE,THU,SAT", "15:00 - 16:00", "C-109", "Dr. Pavani Reddy"),
                offering("2026-27 ODD", "Fail/ReCourse Registration", "23MT1001", "Linear Algebra & Calculus", 4, "3-1-0", "All Departments", "G1", "MON,THU", "16:00 - 17:00", "M-201", "Dr. Venkat Narayana"),
                offering("2026-27 ODD", "Detain Course Registration", "24CS2101", "Operating Systems", 4, "3-0-2", "Computer Science", "E1", "TUE,THU,SAT", "14:00 - 15:00", "C-302", "Prof. Harish Kumar"),
                offering("2026-27 ODD", "Certificate Course Registration", "CERT-AWS-01", "AWS Cloud Practitioner Certification", 2, "2-0-0", "All Departments", "WEEKEND", "SAT", "16:00 - 17:00", "ONLINE", "Industry Mentor"),
                offering("2026-27 ODD", "Certificate Course Registration", "CERT-AI-02", "Applied Generative AI Studio", 2, "2-0-0", "All Departments", "WEEKEND", "SAT", "14:00 - 15:00", "ONLINE", "Industry Mentor"),
                offering("2026-27 EVEN", "Regular Course Registration", "24CS3201", "Machine Learning Systems", 4, "3-0-2", "Computer Science", "A1", "MON,WED,FRI", "09:00 - 10:00", "C-301", "Dr. Karthikeya Verma"),
                offering("2026-27 EVEN", "Regular Course Registration", "24CS3202", "Information Security & Cryptography", 3, "3-0-0", "Computer Science", "B1", "MON,WED,FRI", "10:00 - 11:00", "C-305", "Dr. Aravind Rao"),
                offering("2026-27 EVEN", "Regular Course Registration", "24CS3203", "Big Data Engineering", 4, "3-0-2", "Computer Science", "C1", "MON,WED,FRI", "11:15 - 12:15", "R-105", "Prof. Divya Krishnan"),
                offering("2026-27 EVEN", "Regular Course Registration", "24IO3204", "Edge Computing & Sensor Networks", 3, "3-0-0", "Internet of Things (IoT)", "D1", "TUE,THU,SAT", "12:15 - 13:15", "L-110", "Dr. Siddharth Menon")
        );
        offeringRepository.saveAll(defaults);
    }

    @Transactional
    public List<OfferingView> listOfferings(String rawSemester, String rawMode) {
        ensureDefaultOfferings();
        String semester = normalizeSemester(rawSemester);
        String mode = normalizeMode(rawMode);

        List<OfferingView> rows = new ArrayList<>();
        Set<String> seenCodes = new HashSet<>();

        List<SemesterCourseOffering> dbOfferings = offeringRepository.findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAsc(semester);


        for (SemesterCourseOffering off : dbOfferings) {
            if (mode != null && !off.getRegistrationMode().equalsIgnoreCase(mode)) {
                continue;
            }
            seenCodes.add(off.getCourseCode().toUpperCase(Locale.ROOT));
            List<SectionOption> sectionOptions = loadSectionOptionsForOffering(
                    off.getSemester(), off.getCourseCode(), off.getCourseName(),
                    off.getSlotCode(), off.getDayPattern(), off.getTimeFrame(),
                    off.getRoom(), off.getInstructor(), off.getDepartment()
            );
            rows.add(OfferingView.from(off, false, sectionOptions));
        }

        if (demoMode && termService == null && (mode == null || DEFAULT_MODE.equalsIgnoreCase(mode)) && subjectRepository != null) {
            List<Subject> subjects = subjectRepository.findAll();
            int idx = 0;
            for (Subject s : subjects) {
                String code = s.getCode() != null && !s.getCode().isBlank() ? s.getCode().trim() : "CRS-" + s.getId();
                if (seenCodes.contains(code.toUpperCase(Locale.ROOT))) {
                    continue;
                }
                seenCodes.add(code.toUpperCase(Locale.ROOT));
                SlotDefinition fallbackSlot = TIMETABLE_SLOTS.get(idx % TIMETABLE_SLOTS.size());
                idx++;
                Course linkedCourse = s.getCourse();
                String dept = linkedCourse != null && linkedCourse.getCategory() != null ? linkedCourse.getCategory() : "Core";
                String instr = linkedCourse != null && linkedCourse.getInstructor() != null ? linkedCourse.getInstructor() : "Faculty";
                String room = s.getRoom() != null ? s.getRoom() : "Main Block";
                List<SectionOption> sectionOptions = loadSectionOptionsForOffering(
                        semester, code, s.getName(),
                        fallbackSlot.slotCode(), fallbackSlot.dayPattern(), fallbackSlot.timeFrame(),
                        room, instr, dept
                );
                rows.add(new OfferingView(
                        s.getId(),
                        semester,
                        DEFAULT_MODE,
                        code,
                        s.getName(),
                        s.getCredit() == null || s.getCredit() <= 0 ? 3 : s.getCredit(),
                        "3-0-0",
                        dept,
                        fallbackSlot.slotCode(),
                        fallbackSlot.dayPattern(),
                        fallbackSlot.timeFrame(),
                        room,
                        instr,
                        false,
                        sectionOptions
                ));
            }
        }

        return rows;
    }

    @Transactional
    public SemesterCourseOffering createOffering(CreateOfferingRequest req, User actor) {
        if (actor.isSuspended() || !actor.isActive()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (actor.getRole()!=Role.ADMIN && (institutionService==null||req==null||!institutionService.managesAcademicDepartment(actor,req.department())))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Course offering is outside your delegated academic scope.");
        if (req == null || isBlank(req.courseCode()) || isBlank(req.courseName())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course code and course name are required.");
        }
        String semester = normalizeSemester(req.semester());
        assertOfferingSetup(semester);
        if (!REGISTRATION_MODES.contains(normalizeMode(req.registrationMode())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid registration mode.");
        if (req.credits() < 1 || req.credits() > 60)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Credits must be between 1 and 60.");
        String code = req.courseCode().trim().toUpperCase(Locale.ROOT);
        if (offeringRepository.findBySemesterIgnoreCaseAndCourseCodeIgnoreCase(semester, code).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Course code " + code + " is already offered in " + semester + ".");
        }
        SlotDefinition matchedSlot = findSlotDefinition(req.slotCode());
        return offeringRepository.save(SemesterCourseOffering.builder()
                .semester(semester)
                .registrationMode(normalizeMode(req.registrationMode()))
                .courseCode(code)
                .courseName(req.courseName().trim())
                .credits(req.credits() <= 0 ? 3 : req.credits())
                .ltp(isBlank(req.ltp()) ? "3-0-0" : req.ltp().trim())
                .department(isBlank(req.department()) ? "All Departments" : req.department().trim())
                .slotCode(matchedSlot != null ? matchedSlot.slotCode() : (isBlank(req.slotCode()) ? "A1" : req.slotCode().trim().toUpperCase(Locale.ROOT)))
                .dayPattern(isBlank(req.dayPattern()) ? (matchedSlot != null ? matchedSlot.dayPattern() : "MON,WED,FRI") : req.dayPattern().trim().toUpperCase(Locale.ROOT))
                .timeFrame(isBlank(req.timeFrame()) ? (matchedSlot != null ? matchedSlot.timeFrame() : "09:00 - 10:00") : req.timeFrame().trim())
                .room(isBlank(req.room()) ? "C-301" : req.room().trim())
                .instructor(isBlank(req.instructor()) ? actor.getName() : req.instructor().trim())
                .active(true)
                .build());
    }

    @Transactional(readOnly = true)
    public StudentAccessOverview getAccessOverview(String studentIdentifier) {
        Student student = resolveStudent(studentIdentifier);
        String username = student.getUser() != null ? student.getUser().getUsername() : student.getInstitutionalId();
        double outstandingDue = computeOutstandingFeeDue(username, student);
        boolean feesCleared = outstandingDue <= 0.0;

        Map<String, SemesterRegistrationAccess> bySem = new HashMap<>();
        for (SemesterRegistrationAccess item : accessRepository.findByStudentUsernameOrderByGrantedAtDesc(username)) {
            bySem.put(item.getSemester().toUpperCase(Locale.ROOT), item);
        }

        List<CourseRegistration> allRegistrations = registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(username);

        List<SemesterAccessItem> semesters = availableSemesters().stream()
                .map(sem -> {
                    SemesterRegistrationAccess row = bySem.get(sem.toUpperCase(Locale.ROOT));
                    long count = allRegistrations.stream()
                            .filter(r -> sem.equalsIgnoreCase(r.getSemester()))
                            .count();
                    return new SemesterAccessItem(
                            sem,
                            row != null && row.isAccessGranted(),
                            row != null && row.isRegistrationSaved(),
                            row == null ? null : row.getSavedAt(),
                            count,
                            row == null ? null : row.getGrantedBy(),
                            row == null ? null : row.getGrantedAt(),
                            row == null ? null : row.getRemarks(),
                            row == null ? null : row.getRevokedBy(),
                            row == null ? null : row.getRevokedAt()
                    );
                })
                .toList();

        return new StudentAccessOverview(
                student.getId(),
                username,
                student.getName(),
                student.getBranch(),
                outstandingDue,
                feesCleared,
                semesters,
                allRegistrations
        );
    }

    @Transactional
    public StudentAccessOverview grantSemesterAccess(
            String studentIdentifier,
            String rawSemester,
            String remarks,
            User actor
    ) {
        assertFacultyOrAdminActive(actor);
        Student student = resolveStudent(studentIdentifier);
        assertAdvisorScope(actor, student);
        String username = student.getUser() != null ? student.getUser().getUsername() : student.getInstitutionalId();
        String semester = normalizeSemester(rawSemester);
        if (termService != null) {
            var term = termService.require(semester);
            if (term.getState() != AcademicTerm.State.FACULTY_AUTHORIZATION_OPEN
                && !term.registrationOpen(LocalDateTime.now()))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Faculty authorization is closed for this term.");
        }
        if (student.getUser() != null && (!student.getUser().isActive() || student.getUser().isSuspended()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Student account is inactive or suspended.");

        double outstandingDue = computeOutstandingFeeDue(username, student);
        if (!hasTermDemand(username,semester))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Finance has not generated a fee demand for this term.");
        if (outstandingDue > 0.0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot grant semester course registration access: student still has pending fee dues of INR "
                            + Math.round(outstandingDue) + ". Clear all fee dues first."
            );
        }

        SemesterRegistrationAccess row = accessRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(username, semester)
                .orElseGet(() -> SemesterRegistrationAccess.builder()
                        .studentUsername(username)
                        .semester(semester)
                        .build());

        if (row.isRegistrationSaved()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student has already saved registration for " + semester
                            + ". Deregister the saved courses first before opening registration again."
            );
        }

        boolean newlyGranted = !row.isAccessGranted();
        row.setAccessGranted(true);
        row.setGrantedBy(actor.getUsername());
        row.setFeeDueAtGrant(outstandingDue);
        row.setRemarks(isBlank(remarks) ? "Fee dues cleared & verified for semester course registration" : remarks.trim());
        row.setGrantedAt(LocalDateTime.now());
        row.setRevokedBy(null);
        row.setRevokedAt(null);
        accessRepository.save(row);

        if (auditService != null) {
            auditService.record(
                    actor.getUsername(),
                    actor.getRole().name(),
                    ErpModule.STUDENT_RECORDS,
                    "SemesterRegistrationAccess",
                    username + ":" + semester,
                    "FACULTY_FEE_VERIFY_GRANT_REG",
                    "INFO",
                    "Granted " + semester + " course registration access for " + username,
                    "LOCKED",
                    "OPEN"
            );
        }

        if (newlyGranted && notificationService != null)
            notificationService.pushByUsername(username, "INFO", "Faculty authorized course registration for " + semester,
                    "CURRICULUM", semester);
        return getAccessOverview(username);
    }

    @Transactional
    public StudentAccessOverview revokeSemesterAccess(
            String studentIdentifier,
            String rawSemester,
            String remarks,
            User actor
    ) {
        assertFacultyOrAdminActive(actor);
        Student student = resolveStudent(studentIdentifier);
        assertAdvisorScope(actor, student);
        String username = student.getUser() != null ? student.getUser().getUsername() : student.getInstitutionalId();
        String semester = normalizeSemester(rawSemester);

        SemesterRegistrationAccess row = accessRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(username, semester)
                .orElseGet(() -> SemesterRegistrationAccess.builder()
                        .studentUsername(username)
                        .semester(semester)
                        .build());
        row.setAccessGranted(false);
        row.setRevokedBy(actor.getUsername());
        row.setRevokedAt(LocalDateTime.now());
        if (!isBlank(remarks)) {
            row.setRemarks(remarks.trim());
        }
        accessRepository.save(row);

        if (auditService != null) {
            auditService.record(
                    actor.getUsername(),
                    actor.getRole().name(),
                    ErpModule.STUDENT_RECORDS,
                    "SemesterRegistrationAccess",
                    username + ":" + semester,
                    "FACULTY_REVOKE_REG_ACCESS",
                    "WARNING",
                    "Revoked " + semester + " course registration access for " + username,
                    "OPEN",
                    "LOCKED"
            );
        }

        return getAccessOverview(username);
    }

    @Transactional
    public StudentAccessOverview deregisterCourses(
            String studentIdentifier,
            String rawSemester,
            Long registrationId,
            String remarks,
            User actor
    ) {
        assertFacultyOrAdminActive(actor);
        Student student = resolveStudent(studentIdentifier);
        assertAdvisorScope(actor, student);
        String username = student.getUser() != null ? student.getUser().getUsername() : student.getInstitutionalId();
        String semester = normalizeSemester(rawSemester);

        List<CourseRegistration> targets;
        if (registrationId != null) {
            CourseRegistration single = registrationRepository.findById(registrationId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registered course not found."));
            if (!username.equalsIgnoreCase(single.getStudentUsername())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Registration does not belong to selected student.");
            }
            semester = single.getSemester();
            targets = List.of(single);
        } else {
            targets = registrationRepository.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(username, semester);
        }

        assertRegistrationOpen(semester);
        if (termService != null && isBlank(remarks))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A correction reason is required.");
        if (targets.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No registered courses found to deregister for " + semester + ".");
        }

        for (CourseRegistration reg : targets) {
            removeErpCourseArtifacts(student, reg);
            registrationRepository.delete(reg);
        }

        List<CourseRegistration> remaining = registrationRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(username, semester);
        student.setActiveCoursesCount((int) remaining.stream().filter(r -> isSavedStatus(r.getStatus())).count());
        studentRepository.save(student);

        // Unlock registrationSaved state and lock accessGranted so Faculty explicitly re-opens registration
        String finalSem = semester;
        SemesterRegistrationAccess row = accessRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(username, finalSem)
                .orElseGet(() -> SemesterRegistrationAccess.builder()
                        .studentUsername(username)
                        .semester(finalSem)
                        .build());
        row.setRegistrationSaved(false);
        row.setSavedAt(null);
        row.setAccessGranted(false);
        row.setRevokedBy(actor.getUsername());
        row.setRevokedAt(LocalDateTime.now());
        row.setRemarks(isBlank(remarks)
                ? "Deregistered course(s) by " + actor.getUsername() + " — ready to re-open registration"
                : remarks.trim());
        accessRepository.save(row);

        if (auditService != null) {
            auditService.record(
                    actor.getUsername(),
                    actor.getRole().name(),
                    ErpModule.STUDENT_RECORDS,
                    "CourseRegistration",
                    username + ":" + semester,
                    "FACULTY_DEREGISTER_COURSES",
                    "WARNING",
                    "Deregistered " + targets.size() + " course(s) in " + semester + " for " + username,
                    "SAVED",
                    "DEREGISTERED"
            );
        }

        return getAccessOverview(username);
    }

    @Transactional
    public StudentWorkspaceResponse getStudentWorkspace(User studentUser, String rawSemester, String rawMode) {
        String semester = normalizeStudentSemester(rawSemester);
        String mode = normalizeMode(rawMode);

        Student student = studentRepository.findByUser(studentUser)
                .or(() -> studentRepository.findByInstitutionalId(studentUser.getUsername()))
                .orElse(null);

        List<String> configuredSemesters = availableSemesters();
        boolean termConfigured = !semester.isBlank() && configuredSemesters.contains(semester);
        double outstandingDue = computeOutstandingFeeDue(studentUser.getUsername(), student);
        boolean demandGenerated = termConfigured && hasTermDemand(studentUser.getUsername(), semester);
        boolean feesCleared = demandGenerated && outstandingDue <= 0.0;

        SemesterRegistrationAccess accessRow = !termConfigured ? null : accessRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(studentUser.getUsername(), semester)
                .orElse(null);
        boolean accessGranted = accessRow != null && accessRow.isAccessGranted();
        boolean registrationSaved = accessRow != null && accessRow.isRegistrationSaved();
        LocalDateTime savedAt = accessRow == null ? null : accessRow.getSavedAt();

        // Strictly hide registration content before Faculty verification AND lock again automatically after Save
        boolean windowOpen = termConfigured && (termService == null || termService.registrationOpen(semester));
        boolean contentVisible = student!=null && demandGenerated && windowOpen && feesCleared && accessGranted && !registrationSaved && !studentUser.isSuspended();

        List<String> lockReasons = new ArrayList<>();
        if (student == null) lockReasons.add("Student profile is not linked. Contact the administration.");
        if (!termConfigured) lockReasons.add("No academic term has been configured by the university.");
        if (termConfigured && !demandGenerated && !registrationSaved) lockReasons.add("Finance has not generated a fee demand for this term.");
        if (termConfigured && !windowOpen && !registrationSaved) lockReasons.add("University registration window is closed.");
        if (studentUser.isSuspended()) {
            lockReasons.add("Account suspended — ERP portal is restricted to view-only mode.");
        }
        if (outstandingDue > 0) {
            lockReasons.add("Clear all pending fee dues (INR " + Math.round(outstandingDue) + ") in Fees & Payments before verification.");
        }
        if (termConfigured && demandGenerated && feesCleared && !accessGranted && !registrationSaved) {
            lockReasons.add("Contact your Faculty Advisor for Fee Verification to open course registration for " + semester + ".");
        }
        // A locked window must never expose course offerings, but the student can
        // still read their own existing selections and approval state.
        List<CourseRegistration> registrations = semester.isBlank() ? List.of() : registrationRepository
            .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(studentUser.getUsername(), semester);
        boolean pending = registrations.stream().anyMatch(r -> "SUBMITTED".equals(r.getStatus()));
        if (pending) {
            lockReasons.add("Registration submitted; awaiting faculty advisor approval.");
        } else if (registrationSaved) {
            lockReasons.add("Course registration for " + semester + " has been saved to ERP and locked again. View courses in Time Tables / Courses & Subjects or ask Faculty to deregister & re-open.");
        }

        boolean canModify = contentVisible;

        if (!contentVisible) {
            return new StudentWorkspaceResponse(
                    semester,
                    configuredSemesters,
                    mode,
                    studentUser.getUsername(),
                    studentUser.getName(),
                    student != null && student.getBranch() != null ? student.getBranch() : studentUser.getDepartment(),
                    outstandingDue,
                    feesCleared,
                    termConfigured,
                    demandGenerated,
                    windowOpen,
                    accessGranted,
                    registrationSaved,
                    savedAt,
                    false,
                    false,
                    false,
                    accessRow == null ? null : accessRow.getGrantedBy(),
                    accessRow == null ? null : accessRow.getGrantedAt(),
                    lockReasons,
                    registrations.stream().mapToInt(CourseRegistration::getCredits).sum(),
                    maxCredits(semester),
                    List.of(),
                    List.of(),
                    registrations
            );
        }

        ensureDefaultOfferings();

        Set<String> registeredCodes = new HashSet<>();
        int totalCredits = 0;
        for (CourseRegistration reg : registrations) {
            registeredCodes.add(reg.getCourseCode().toUpperCase(Locale.ROOT));
            totalCredits += reg.getCredits();
        }

        List<OfferingView> offerings = registrationSaved
                ? List.of()
                : listOfferings(semester, mode).stream()
                        .filter(o -> eligibleDepartment(studentUser, o.department()))
                        .map(o -> new OfferingView(
                                o.id(), o.semester(), o.registrationMode(), o.courseCode(), o.courseName(),
                                o.credits(), o.ltp(), o.department(), o.slotCode(), o.dayPattern(),
                                o.timeFrame(), o.room(), o.instructor(),
                                registeredCodes.contains(o.courseCode().toUpperCase(Locale.ROOT)),
                                o.sections()
                        ))
                        .toList();

        boolean canSave = canModify && !registrations.isEmpty();

        return new StudentWorkspaceResponse(
                semester,
                configuredSemesters,
                mode,
                studentUser.getUsername(),
                studentUser.getName(),
                student != null && student.getBranch() != null ? student.getBranch() : studentUser.getDepartment(),
                outstandingDue,
                feesCleared,
                termConfigured,
                demandGenerated,
                windowOpen,
                accessGranted,
                registrationSaved,
                savedAt,
                true,
                canModify,
                canSave,
                accessRow == null ? null : accessRow.getGrantedBy(),
                accessRow == null ? null : accessRow.getGrantedAt(),
                lockReasons,
                totalCredits,
                maxCredits(semester),
                TIMETABLE_SLOTS,
                offerings,
                registrations
        );
    }

    @Transactional
    public CourseRegistration registerCourse(User studentUser, RegisterCourseRequest request) {
        if (studentUser.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot register courses.");
        }
        if (request == null || isBlank(request.courseCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course code is required.");
        }

        String semester = normalizeSemester(request.semester());
        String mode = normalizeMode(request.registrationMode());
        assertRegistrationOpen(semester);
        if (!REGISTRATION_MODES.contains(mode))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid registration mode.");
        String courseCode = request.courseCode().trim().toUpperCase(Locale.ROOT);

        Student student = studentRepository.findByUser(studentUser)
                .or(() -> studentRepository.findByInstitutionalId(studentUser.getUsername()))
                .orElse(null);

        if (student == null) throw new ResponseStatusException(HttpStatus.CONFLICT,"Student profile is required.");
        if (!hasTermDemand(studentUser.getUsername(),semester))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Finance has not generated a fee demand for this term.");
        double outstandingDue = computeOutstandingFeeDue(studentUser.getUsername(), student);
        if (outstandingDue > 0.0) {
            throw new ResponseStatusException(
                    HttpStatus.PAYMENT_REQUIRED,
                    "Clear all pending fee dues (INR " + Math.round(outstandingDue) + ") before course registration."
            );
        }

        SemesterRegistrationAccess accessRow = (termService != null
                ? accessRepository.lockAccess(studentUser.getUsername(), semester)
                : accessRepository.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(studentUser.getUsername(), semester))
                .orElse(null);
        if (accessRow == null || !accessRow.isAccessGranted()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Contact your Faculty for fee verification to open course registration for " + semester + "."
            );
        }
        if (accessRow.isRegistrationSaved()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Semester registration is already saved in ERP. Ask your Faculty to deregister and re-open registration."
            );
        }

        if (registrationRepository.existsByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseAndCourseCodeIgnoreCase(
                studentUser.getUsername(), semester, courseCode)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    courseCode + " is already selected for " + semester + "."
            );
        }

        OfferingView resolvedOffering = listOfferings(semester, mode).stream()
                .filter(o -> o.courseCode().equalsIgnoreCase(courseCode))
                .filter(o -> eligibleDepartment(studentUser, o.department()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Course is not offered for this term, registration mode or department."));

        String courseName = resolvedOffering != null ? resolvedOffering.courseName()
                : (isBlank(request.courseName()) ? courseCode : request.courseName().trim());
        int credits = resolvedOffering != null ? resolvedOffering.credits()
                : (request.credits() <= 0 ? 3 : request.credits());
        String slotCode = resolvedOffering != null ? resolvedOffering.slotCode()
                : (isBlank(request.slotCode()) ? "G1" : request.slotCode().trim().toUpperCase(Locale.ROOT));
        String dayPattern = resolvedOffering != null ? resolvedOffering.dayPattern()
                : (isBlank(request.dayPattern()) ? "MON,THU" : request.dayPattern().trim().toUpperCase(Locale.ROOT));
        String timeFrame = resolvedOffering != null ? resolvedOffering.timeFrame()
                : (isBlank(request.timeFrame()) ? "16:00 - 17:00" : request.timeFrame().trim());
        String room = resolvedOffering != null ? resolvedOffering.room() : "Main Block";
        String instructor = resolvedOffering != null ? resolvedOffering.instructor() : "Faculty";
        String sectionCode = isBlank(request.sectionCode()) ? "S11" : request.sectionCode().trim().toUpperCase(Locale.ROOT);
        String facultyUsername = null;

        if (resolvedOffering != null && resolvedOffering.sections() != null && !resolvedOffering.sections().isEmpty()) {
            SectionOption chosenSection = isBlank(request.sectionCode())
                    ? resolvedOffering.sections().get(0)
                    : resolvedOffering.sections().stream()
                            .filter(sec -> sec.sectionCode().equalsIgnoreCase(request.sectionCode().trim()))
                            .findFirst()
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST,
                                    "Invalid section '" + request.sectionCode() + "' selected for " + courseCode + "."
                            ));
            if (chosenSection.enrolledCount() >= chosenSection.capacity())
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Section capacity reached.");
            if (termService != null && isBlank(chosenSection.facultyUsername()))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Faculty allocation is incomplete.");
            sectionCode = chosenSection.sectionCode();
            facultyUsername = chosenSection.facultyUsername();
            instructor = chosenSection.facultyName();
            slotCode = chosenSection.slotCode();
            dayPattern = chosenSection.dayPattern();
            timeFrame = chosenSection.timeFrame();
            room = chosenSection.room();
        }

        if (termService != null && (resolvedOffering.sections() == null || resolvedOffering.sections().isEmpty()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No allocated section for this course.");
        List<CourseRegistration> existingForSem = registrationRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(studentUser.getUsername(), semester);

        int currentCredits = existingForSem.stream().mapToInt(CourseRegistration::getCredits).sum();
        if (currentCredits + credits > maxCredits(semester)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Credit limit exceeded (" + (currentCredits + credits) + " / " + maxCredits(semester) + " maximum credits)."
            );
        }

        if (!isBlank(slotCode)) {
            for (CourseRegistration ex : existingForSem) {
                if (scheduleClash(dayPattern,timeFrame,slotCode,ex.getDayPattern(),ex.getTimeFrame(),ex.getSlotCode())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Timetable slot clash on " + slotCode + ": already occupied by " + ex.getCourseCode()
                                    + (ex.getCourseName() != null ? " (" + ex.getCourseName() + ")" : "") + ". Select another section if available."
                    );
                }
            }
        }

        return registrationRepository.save(CourseRegistration.builder()
                .studentUsername(studentUser.getUsername())
                .semester(semester)
                .registrationMode(mode)
                .sectionCode(sectionCode)
                .facultyUsername(facultyUsername)
                .courseCode(courseCode)
                .courseName(courseName)
                .credits(credits)
                .slotCode(slotCode)
                .dayPattern(dayPattern)
                .timeFrame(timeFrame)
                .room(room)
                .instructor(instructor)
                .status("DRAFT")
                .mentorApprovedBy(accessRow.getGrantedBy())
                .createdAt(LocalDateTime.now())
                .build());
    }

    @Transactional
    public void dropCourse(User studentUser, Long registrationId) {
        if (studentUser.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot modify registrations.");
        }
        CourseRegistration reg = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course registration not found."));
        if (!studentUser.getUsername().equalsIgnoreCase(reg.getStudentUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only remove your own course selections.");
        }

        SemesterRegistrationAccess accessRow = accessRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(studentUser.getUsername(), reg.getSemester())
                .orElse(null);
        if ((accessRow != null && accessRow.isRegistrationSaved()) || !"DRAFT".equalsIgnoreCase(reg.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Saved courses are locked in ERP. Contact your Faculty to deregister this course."
            );
        }
        if (accessRow == null || !accessRow.isAccessGranted()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Registration access for this semester is closed.");
        }

        assertRegistrationOpen(reg.getSemester());
        registrationRepository.delete(reg);
    }

    @Transactional
    public StudentWorkspaceResponse saveSemesterRegistration(User studentUser, String rawSemester) {
        if (studentUser.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot save registration.");
        }
        String semester = normalizeSemester(rawSemester);
        assertRegistrationOpen(semester);
        Student student = studentRepository.findByUser(studentUser)
                .or(() -> studentRepository.findByInstitutionalId(studentUser.getUsername()))
                .orElse(null);

        if (!hasTermDemand(studentUser.getUsername(),semester))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Finance has not generated a fee demand for this term.");
        double outstandingDue = computeOutstandingFeeDue(studentUser.getUsername(), student);
        if (outstandingDue > 0.0) {
            throw new ResponseStatusException(
                    HttpStatus.PAYMENT_REQUIRED,
                    "Clear all pending fee dues (INR " + Math.round(outstandingDue) + ") before saving registration."
            );
        }

        SemesterRegistrationAccess accessRow = (termService != null
                ? accessRepository.lockAccess(studentUser.getUsername(), semester)
                : accessRepository.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(studentUser.getUsername(), semester))
                .orElse(null);
        if (accessRow == null || !accessRow.isAccessGranted()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Registration access for " + semester + " has not been opened by Faculty."
            );
        }
        if (accessRow.isRegistrationSaved()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Semester registration is already saved in ERP for " + semester + "."
            );
        }

        List<CourseRegistration> registrations = registrationRepository
                .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(studentUser.getUsername(), semester);
        if (registrations.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Add at least one semester course to your timetable before clicking Save."
            );
        }

        if (termService != null) {
            if (student == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Student profile is missing.");
            int creditSum = registrations.stream().mapToInt(CourseRegistration::getCredits).sum();
            if (creditSum > maxCredits(semester)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Credit limit exceeded.");
            for (CourseRegistration reg : registrations.stream().filter(r -> !isSavedStatus(r.getStatus())).sorted(Comparator.comparing(CourseRegistration::getCourseCode)).toList()) {
                if (!"DRAFT".equals(reg.getStatus()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Registration contains a non-draft selection.");
                CourseSection sec = sectionRepository.lockSection(semester,reg.getCourseCode(),reg.getSectionCode())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,"Section no longer available."));
                if (!sec.isActive() || isBlank(sec.getFacultyUsername()) ||
                    registrationRepository.countBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCaseAndStatusIn(
                        semester,reg.getCourseCode(),reg.getSectionCode(),List.copyOf(SAVED_STATUSES)) >= sec.getCapacity())
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Section is unavailable or full: "+reg.getCourseCode());
            }
        }
        LocalDateTime now = LocalDateTime.now();
        if (termService != null) {
            int submittedCount = 0;
            for (CourseRegistration reg : registrations) {
                // Previously confirmed selections remain confirmed during a
                // partial deregistration/re-registration correction.
                if (isSavedStatus(reg.getStatus())) continue;
                reg.setStatus("SUBMITTED");
                registrationRepository.save(reg);
                submittedCount++;
            }
            accessRow.setRegistrationSaved(true);
            accessRow.setAccessGranted(false);
            accessRow.setSavedAt(now);
            accessRepository.save(accessRow);
            auditService.record(studentUser.getUsername(),Role.STUDENT.name(),ErpModule.CURRICULUM,
                "CourseRegistration",studentUser.getUsername()+":"+semester,"SUBMIT_REGISTRATION","INFO",
                submittedCount > 0 ? "Submitted registration for faculty review" : "Locked existing confirmed registration",
                "DRAFT", submittedCount > 0 ? "SUBMITTED" : "CONFIRMED");
            return getStudentWorkspace(studentUser,semester,DEFAULT_MODE);
        }
        for (CourseRegistration reg : registrations) {
            reg.setStatus("SAVED");
            reg.setConfirmedBy(studentUser.getUsername());
            registrationRepository.save(reg);
            if (student != null) {
                syncCourseToErp(student, reg);
            }
        }

        if (student != null) {
            student.setActiveCoursesCount(registrations.size());
            studentRepository.save(student);
        }

        accessRow.setRegistrationSaved(true);
        accessRow.setSavedAt(now);
        accessRow.setAccessGranted(false);
        accessRepository.save(accessRow);

        if (auditService != null) {
            auditService.record(
                    studentUser.getUsername(),
                    Role.STUDENT.name(),
                    ErpModule.CURRICULUM,
                    "CourseRegistration",
                    studentUser.getUsername() + ":" + semester,
                    "SAVE_SEMESTER_REGISTRATION",
                    "INFO",
                    "Saved and synced " + registrations.size() + " course(s) to ERP for " + semester,
                    "DRAFT",
                    "SAVED"
            );
        }

        if (eventBusService != null) {
            eventBusService.publish(
                    DomainEventType.SEMESTER_REGISTRATION_APPROVED,
                    ErpModule.STUDENT_RECORDS,
                    "TIMETABLE,EXAMINATION,ENROLLMENTS",
                    studentUser.getUsername(),
                    "{\"semester\":\"" + semester + "\",\"courseCount\":" + registrations.size() + "}"
            );
        }

        return getStudentWorkspace(studentUser, semester, DEFAULT_MODE);
    }

    @Transactional
    public StudentAccessOverview reviewRegistration(String studentIdentifier, String rawSemester, boolean approve, String reason, User actor) {
        assertFacultyOrAdminActive(actor);
        Student student = resolveStudent(studentIdentifier);
        assertAdvisorScope(actor,student);
        String username = student.getUser() == null ? student.getInstitutionalId() : student.getUser().getUsername();
        String semester = normalizeSemester(rawSemester);
        AcademicTerm term = termService.require(semester);
        if (term.getState() != AcademicTerm.State.REGISTRATION_OPEN && term.getState() != AcademicTerm.State.REGISTRATION_CLOSED)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Registration review is closed for this term.");
        if (!approve && isBlank(reason))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Provide a reason for returning the registration.");
        var access = accessRepository.lockAccess(username,semester)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,"Registration access record missing."));
        var all = registrationRepository.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(username,semester);
        var submitted = all.stream().filter(r -> "SUBMITTED".equals(r.getStatus())).toList();
        if (submitted.isEmpty() || all.stream().anyMatch(r -> !"SUBMITTED".equals(r.getStatus()) && !isSavedStatus(r.getStatus())))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"There is no pending registration to review.");
        if (approve) {
            if (student.getUser()==null || student.getUser().isSuspended() || !student.getUser().isActive()
                    || !hasTermDemand(username,semester) || computeOutstandingFeeDue(username,student)>0)
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Student eligibility or financial clearance changed.");
            if (all.stream().mapToInt(CourseRegistration::getCredits).sum()>term.getMaxCredits())
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Credit limit exceeded.");
            for (var reg : submitted.stream().sorted(Comparator.comparing(CourseRegistration::getCourseCode)).toList()) {
                var sec = sectionRepository.lockSection(semester,reg.getCourseCode(),reg.getSectionCode())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,"Section no longer available."));
                if (!sec.isActive() || isBlank(sec.getFacultyUsername()) ||
                    registrationRepository.countBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCaseAndStatusIn(
                         semester,reg.getCourseCode(),reg.getSectionCode(),List.copyOf(SAVED_STATUSES))>=sec.getCapacity())
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Section is unavailable or full: "+reg.getCourseCode());
                reg.setStatus("CONFIRMED");
                reg.setMentorApprovedBy(actor.getUsername());
                reg.setConfirmedBy(actor.getUsername());
                registrationRepository.save(reg);
                syncCourseToErp(student,reg);
            }
            student.setActiveCoursesCount((int) all.stream().filter(r -> isSavedStatus(r.getStatus())).count());
            studentRepository.save(student);
            eventBusService.publish(DomainEventType.SEMESTER_REGISTRATION_APPROVED,ErpModule.STUDENT_RECORDS,
                 "TIMETABLE,EXAMINATION,ENROLLMENTS",username,"{\"semester\":\""+semester+"\",\"courseCount\":"+submitted.size()+"}");
        } else {
            for (var reg : submitted) { reg.setStatus("DRAFT"); registrationRepository.save(reg); }
            access.setRegistrationSaved(false);
            access.setAccessGranted(term.registrationOpen(LocalDateTime.now()));
            access.setSavedAt(null);
            access.setRemarks(reason.trim());
            accessRepository.save(access);
        }
        auditService.record(actor.getUsername(),actor.getRole().name(),ErpModule.CURRICULUM,"CourseRegistration",
                username+":"+semester,approve?"APPROVE_REGISTRATION":"RETURN_REGISTRATION","INFO",
                approve?"Faculty approved enrollment":reason.trim(),"SUBMITTED",approve?"CONFIRMED":"DRAFT");
        if(notificationService!=null) notificationService.pushByUsername(username,"INFO",
                approve?"Registration approved for "+semester:"Registration returned: "+reason.trim(),"CURRICULUM",semester);
        return getAccessOverview(username);
    }

    @Transactional(readOnly = true)
    public TimetableWorkspaceResponse getTimetableWorkspace(
            User actor,
            String rawAcademicYear,
            String rawSemester,
            String studentIdentifier
    ) {
        String academicYear = normalizeAcademicYearParam(rawAcademicYear);
        String semesterTerm = normalizeSemesterTermParam(rawSemester);
        String resolvedSemester = resolveCanonicalSemester(academicYear, semesterTerm);

        Student targetStudent = null;
        String studentUsername = null;
        if (actor.getRole() == Role.STUDENT) {
            studentUsername = actor.getUsername();
            targetStudent = studentRepository.findByUser(actor)
                    .or(() -> studentRepository.findByInstitutionalId(actor.getUsername()))
                    .orElse(null);
        } else if (!isBlank(studentIdentifier)) {
            targetStudent = resolveStudent(studentIdentifier);
            assertAdvisorScope(actor,targetStudent);
            studentUsername = targetStudent.getUser() != null
                    ? targetStudent.getUser().getUsername()
                    : targetStudent.getInstitutionalId();
        }

        List<CourseRegistration> sourceRegs = studentUsername != null
                ? registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(studentUsername)
                : registrationRepository.findByStatusInOrderByCreatedAtDesc(List.copyOf(SAVED_STATUSES));

        if (studentUsername == null && actor.getRole() != Role.ADMIN) {
            if (actor.getRole() != Role.FACULTY)
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Not authorized to view institutional timetables.");
            sourceRegs = sourceRegs.stream().filter(r -> actor.getUsername().equalsIgnoreCase(r.getFacultyUsername())).toList();
        }
        List<CourseRegistration> savedCourses = sourceRegs.stream()
                .filter(r -> isSavedStatus(r.getStatus()))
                .filter(r -> matchesYearAndSemester(r.getSemester(), academicYear, semesterTerm))
                .toList();

        boolean accessGranted = false;
        boolean registrationSaved = !savedCourses.isEmpty();
        LocalDateTime savedAt = null;
        if (studentUsername != null && resolvedSemester != null) {
            SemesterRegistrationAccess accessRow = accessRepository
                    .findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(studentUsername, resolvedSemester)
                    .orElse(null);
            if (accessRow != null) {
                accessGranted = accessRow.isAccessGranted();
                registrationSaved = accessRow.isRegistrationSaved() || !savedCourses.isEmpty();
                savedAt = accessRow.getSavedAt();
            }
        }

        Set<String> years = new LinkedHashSet<>(termService == null ? AVAILABLE_ACADEMIC_YEARS : List.of());
        for (String sem : availableSemesters()) {
            years.add(parseAcademicYear(sem));
        }
        for (CourseRegistration reg : sourceRegs) {
            String y = parseAcademicYear(reg.getSemester());
            if (!y.isBlank()) {
                years.add(y);
            }
        }
        List<String> yearOptions = new ArrayList<>(years);
        yearOptions.add("All Years");

        List<String> semesterOptions = new ArrayList<>(AVAILABLE_SEMESTER_TERMS);
        semesterOptions.add("All Semesters");

        int totalCredits = savedCourses.stream().mapToInt(CourseRegistration::getCredits).sum();

        return new TimetableWorkspaceResponse(
                academicYear,
                semesterTerm,
                resolvedSemester,
                yearOptions,
                semesterOptions,
                studentUsername,
                targetStudent != null ? targetStudent.getName() : (studentUsername == null ? null : actor.getName()),
                accessGranted,
                registrationSaved,
                savedAt,
                totalCredits,
                TIMETABLE_SLOTS,
                savedCourses
        );
    }

    @Transactional
    public void syncOfferingsAndSavedRegistrationsToErp() {
        ensureDefaultOfferings();
        if (courseRepository == null || subjectRepository == null) {
            return;
        }

        for (SemesterCourseOffering off : offeringRepository.findAll()) {
            ensureCourseAndSubject(
                    off.getCourseCode(),
                    off.getCourseName(),
                    off.getCredits(),
                    off.getDepartment(),
                    off.getInstructor(),
                    off.getRoom()
            );
            loadSectionOptionsForOffering(
                    off.getSemester(), off.getCourseCode(), off.getCourseName(),
                    off.getSlotCode(), off.getDayPattern(), off.getTimeFrame(),
                    off.getRoom(), off.getInstructor(), off.getDepartment()
            );
        }

        List<CourseRegistration> savedRegs = registrationRepository.findByStatusInOrderByCreatedAtDesc(List.copyOf(SAVED_STATUSES));
        for (CourseRegistration reg : savedRegs) {
            Student student = resolveStudentOptional(reg.getStudentUsername());
            if (student != null) {
                syncCourseToErp(student, reg);
            } else {
                ensureCourseAndSubject(
                        reg.getCourseCode(),
                        reg.getCourseName(),
                        reg.getCredits(),
                        "Core",
                        reg.getInstructor(),
                        reg.getRoom()
                );
            }
        }
    }

    private List<SectionOption> loadSectionOptionsForOffering(
            String semester,
            String courseCode,
            String courseName,
            String primarySlotCode,
            String primaryDayPattern,
            String primaryTimeFrame,
            String primaryRoom,
            String primaryInstructor,
            String department
    ) {
        if (sectionRepository == null) {
            return List.of(
                    new SectionOption(null, "S11", null, primaryInstructor != null ? primaryInstructor : "Faculty",
                            primarySlotCode != null ? primarySlotCode : "A1",
                            primaryDayPattern != null ? primaryDayPattern : "MON,WED,FRI",
                            primaryTimeFrame != null ? primaryTimeFrame : "09:00 - 10:00",
                            primaryRoom != null ? primaryRoom : "C-301", 60, 0)
            );
        }

        String normSem = normalizeSemester(semester);
        String normCode = courseCode.trim().toUpperCase(Locale.ROOT);
        List<CourseSection> existing = sectionRepository
                .findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndActiveTrueOrderBySectionCodeAsc(normSem, normCode);
        List<User> facultyUsers = userRepository.findByRole(Role.FACULTY).stream()
                .filter(User::isActive)
                .toList();

        if (existing.isEmpty() && termService != null) return List.of();
        if (existing.isEmpty()) {
            int baseSlotIdx = 0;
            for (int i = 0; i < TIMETABLE_SLOTS.size(); i++) {
                if (TIMETABLE_SLOTS.get(i).slotCode().equalsIgnoreCase(primarySlotCode)) {
                    baseSlotIdx = i;
                    break;
                }
            }
            int codeHash = Math.abs(normCode.hashCode());
            List<String> fallbackNames = List.of(
                    primaryInstructor != null && !primaryInstructor.isBlank() ? primaryInstructor : "Dr. Aravind Rao",
                    "Prof. Meenakshi Nair",
                    "Dr. Siddharth Menon"
            );
            List<String> sectionCodes = List.of("S11", "S12", "S13");
            List<CourseSection> created = new ArrayList<>();
            for (int i = 0; i < sectionCodes.size(); i++) {
                SlotDefinition slot = i == 0 && primarySlotCode != null
                        ? new SlotDefinition(primarySlotCode,
                                primaryTimeFrame != null ? primaryTimeFrame : TIMETABLE_SLOTS.get(baseSlotIdx).timeFrame(),
                                primaryDayPattern != null ? primaryDayPattern : TIMETABLE_SLOTS.get(baseSlotIdx).dayPattern())
                        : TIMETABLE_SLOTS.get((baseSlotIdx + i) % TIMETABLE_SLOTS.size());
                User matchedFaculty = resolveFacultyUserForSection(facultyUsers, i == 0 ? primaryInstructor : null, department, codeHash + i);
                String facUser = matchedFaculty != null ? matchedFaculty.getUsername() : null;
                String facName = matchedFaculty != null && matchedFaculty.getName() != null
                        ? matchedFaculty.getName()
                        : fallbackNames.get(i % fallbackNames.size());
                String room = i == 0 && primaryRoom != null ? primaryRoom
                        : ("ONLINE".equalsIgnoreCase(primaryRoom) ? "ONLINE" : "C-" + (301 + ((codeHash + i) % 18)));
                created.add(CourseSection.builder()
                        .semester(normSem)
                        .courseCode(normCode)
                        .courseName(courseName)
                        .sectionCode(sectionCodes.get(i))
                        .facultyUsername(facUser)
                        .facultyName(facName)
                        .slotCode(slot.slotCode())
                        .dayPattern(slot.dayPattern())
                        .timeFrame(slot.timeFrame())
                        .room(room)
                        .capacity(60)
                        .active(true)
                        .build());
            }
            existing = sectionRepository.saveAll(created);
        } else if (termService == null && !facultyUsers.isEmpty()) {
            // Link unlinked default sections when real Faculty users are registered later
            int codeHash = Math.abs(normCode.hashCode());
            for (int i = 0; i < existing.size(); i++) {
                CourseSection sec = existing.get(i);
                if (isBlank(sec.getFacultyUsername())) {
                    User matched = resolveFacultyUserForSection(facultyUsers, sec.getFacultyName(), department, codeHash + i);
                    if (matched != null) {
                        sec.setFacultyUsername(matched.getUsername());
                        if (matched.getName() != null && !matched.getName().isBlank()) {
                            sec.setFacultyName(matched.getName());
                        }
                        sectionRepository.save(sec);
                    }
                }
            }
        }

        List<CourseRegistration> semRegs = registrationRepository
                .findByStatusInOrderByCreatedAtDesc(List.copyOf(SAVED_STATUSES)).stream()
                .filter(r -> normSem.equalsIgnoreCase(r.getSemester()) && normCode.equalsIgnoreCase(r.getCourseCode()))
                .toList();

        return existing.stream()
                .map(sec -> {
                    int enrolled = (int) semRegs.stream()
                            .filter(r -> sec.getSectionCode().equalsIgnoreCase(
                                    isBlank(r.getSectionCode()) ? "S11" : r.getSectionCode()))
                            .count();
                    return new SectionOption(
                            sec.getId(),
                            sec.getSectionCode(),
                            sec.getFacultyUsername(),
                            sec.getFacultyName(),
                            sec.getSlotCode(),
                            sec.getDayPattern(),
                            sec.getTimeFrame(),
                            sec.getRoom(),
                            sec.getCapacity(),
                            enrolled
                    );
                })
                .toList();
    }

    private User resolveFacultyUserForSection(List<User> facultyUsers, String preferredName, String department, int seedIdx) {
        if (facultyUsers == null || facultyUsers.isEmpty()) return null;
        if (!isBlank(preferredName)) {
            for (User u : facultyUsers) {
                if ((u.getName() != null && u.getName().equalsIgnoreCase(preferredName.trim()))
                        || u.getUsername().equalsIgnoreCase(preferredName.trim())) {
                    return u;
                }
            }
        }
        if (!isBlank(department) && !"All Departments".equalsIgnoreCase(department)) {
            List<User> deptMatches = facultyUsers.stream()
                    .filter(u -> u.getDepartment() != null && u.getDepartment().equalsIgnoreCase(department.trim()))
                    .toList();
            if (!deptMatches.isEmpty()) {
                return deptMatches.get(Math.floorMod(seedIdx, deptMatches.size()));
            }
        }
        return facultyUsers.get(Math.floorMod(seedIdx, facultyUsers.size()));
    }

    @Transactional
    public SectionDirectoryResponse listSections(String academicYear, String semesterTerm, String courseCode) {
        ensureDefaultOfferings();
        List<CourseSection> allSections = sectionRepository == null
                ? List.of()
                : sectionRepository.findByActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc();
        List<CourseSection> filtered = allSections.stream()
                .filter(s -> matchesYearAndSemester(s.getSemester(), academicYear, semesterTerm))
                .filter(s -> isBlank(courseCode) || s.getCourseCode().equalsIgnoreCase(courseCode.trim()))
                .toList();
        List<FacultyOption> facultyOptions = userRepository.findByRole(Role.FACULTY).stream()
                .filter(User::isActive)
                .map(u -> new FacultyOption(u.getUsername(), u.getName(), u.getDepartment()))
                .toList();
        return new SectionDirectoryResponse(filtered, facultyOptions);
    }

    @Transactional
    public CourseSection assignSection(AssignSectionRequest req, User actor) {
        assertFacultyOrAdminActive(actor);
        if (sectionRepository == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Section repository unavailable.");
        }
        if (req == null || isBlank(req.courseCode()) || isBlank(req.sectionCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course code and section code are required.");
        }
        String semester = normalizeSemester(req.semester());
        String code = req.courseCode().trim().toUpperCase(Locale.ROOT);
        String secCode = req.sectionCode().trim().toUpperCase(Locale.ROOT);
        assertOfferingSetup(semester);
        var allocationOffering=offeringRepository.findBySemesterIgnoreCaseAndCourseCodeIgnoreCase(semester,code).orElse(null);
        if (termService != null && allocationOffering==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Create the course offering first.");
        if(actor.getRole()!=Role.ADMIN&&(institutionService==null||allocationOffering==null||!institutionService.managesAcademicDepartment(actor,allocationOffering.getDepartment())))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Section allocation outside delegated academic scope.");

        CourseSection section = sectionRepository
                .findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(semester, code, secCode)
                .orElseGet(() -> CourseSection.builder()
                        .semester(semester)
                        .courseCode(code)
                        .courseName(isBlank(req.courseName()) ? code : req.courseName().trim())
                        .sectionCode(secCode)
                        .capacity(60)
                        .active(true)
                        .build());

        if (!isBlank(req.courseName())) section.setCourseName(req.courseName().trim());
        if (!isBlank(req.facultyUsername())) {
            User facUser = userRepository.findByUsername(req.facultyUsername().trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty user not found."));
            if (facUser.getRole() != Role.FACULTY || !facUser.isActive() || facUser.isSuspended()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assigned user must have FACULTY role.");
            }
            if(actor.getRole()!=Role.ADMIN && !institutionService.managesAcademicDepartment(actor,facUser.getDepartment()))
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Faculty outside delegated academic scope.");
            section.setFacultyUsername(facUser.getUsername());
            section.setFacultyName(facUser.getName() != null ? facUser.getName() : facUser.getUsername());
        } else if (!isBlank(req.facultyName())) {
            section.setFacultyName(req.facultyName().trim());
        }
        if (!isBlank(req.slotCode())) {
            SlotDefinition def = findSlotDefinition(req.slotCode());
            section.setSlotCode(def != null ? def.slotCode() : req.slotCode().trim().toUpperCase(Locale.ROOT));
            if (def != null) {
                section.setDayPattern(def.dayPattern());
                section.setTimeFrame(def.timeFrame());
            }
        }
        if (!isBlank(req.dayPattern())) section.setDayPattern(req.dayPattern().trim().toUpperCase(Locale.ROOT));
        if (!isBlank(req.timeFrame())) section.setTimeFrame(req.timeFrame().trim());
        if (!isBlank(req.room())) section.setRoom(req.room().trim());
        if(req.capacity()!=null){
            if(req.capacity()<1 || req.capacity()>1000)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Section capacity must be between 1 and 1000.");
            long confirmed=registrationRepository.countBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCaseAndStatusIn(
                semester,code,secCode,List.copyOf(SAVED_STATUSES));
            if(req.capacity()<confirmed) throw new ResponseStatusException(HttpStatus.CONFLICT,"Capacity below confirmed enrollment.");
            section.setCapacity(req.capacity());
        }
        if (termService != null) {
            if (isBlank(section.getFacultyUsername()) || isBlank(section.getRoom()) || isBlank(section.getDayPattern()) || isBlank(section.getTimeFrame()))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Faculty, time, days and room are required.");
            try {
                var days=Arrays.asList(section.getDayPattern().split("[, ]+"));
                String[] times=section.getTimeFrame().split("\\s*-\\s*");
                if(!List.of("MON","TUE","WED","THU","FRI","SAT","SUN").containsAll(days) || times.length!=2 ||
                    !java.time.LocalTime.parse(times[0]).isBefore(java.time.LocalTime.parse(times[1]))) throw new IllegalArgumentException();
            } catch (RuntimeException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use valid day codes and HH:mm - HH:mm time range.");
            }
            for (CourseSection other : sectionRepository.findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAscSectionCodeAsc(semester)) {
                if (other.getCourseCode().equalsIgnoreCase(code) && other.getSectionCode().equalsIgnoreCase(secCode)) continue;
                boolean sameFaculty = section.getFacultyUsername().equalsIgnoreCase(other.getFacultyUsername());
                boolean sameRoom = !"ONLINE".equalsIgnoreCase(section.getRoom()) && section.getRoom().equalsIgnoreCase(other.getRoom());
                if ((sameFaculty || sameRoom) && scheduleClash(section.getDayPattern(),section.getTimeFrame(),section.getSlotCode(),
                        other.getDayPattern(),other.getTimeFrame(),other.getSlotCode()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Faculty or room timetable conflict with "+other.getCourseCode());
            }
        }
        section.setActive(true);
        return sectionRepository.save(section);
    }

    private void syncCourseToErp(Student student, CourseRegistration reg) {
        if (timeSlotRepository != null && reg.getCourseCode() != null) {
            String title = reg.getCourseCode() + " - " + (reg.getCourseName() == null ? reg.getCourseCode() : reg.getCourseName());
            boolean slotExists = timeSlotRepository.findByStudentId(student.getId()).stream()
                    .anyMatch(ts -> title.equalsIgnoreCase(ts.getTitle()));
            if (!slotExists) {
                timeSlotRepository.save(TimeSlot.builder()
                        .student(student)
                        .title(title)
                        .timeFrame((reg.getDayPattern() == null ? "" : reg.getDayPattern() + " · ")
                                + (reg.getTimeFrame() == null ? "" : reg.getTimeFrame())
                                + (reg.getSlotCode() == null ? "" : " (" + reg.getSlotCode() + ")"))
                        .location(reg.getRoom() == null ? "Campus" : reg.getRoom())
                        .active(true)
                        .build());
            }
        }

        Course matchedCourse = ensureCourseAndSubject(
                reg.getCourseCode(),
                reg.getCourseName(),
                reg.getCredits(),
                "Core",
                reg.getInstructor(),
                reg.getRoom()
        );
        if (enrollmentRepository != null && matchedCourse != null) {
            boolean alreadyEnrolled = enrollmentRepository.findByStudentId(student.getId()).stream()
                    .anyMatch(e -> e.getCourse() != null && Objects.equals(e.getCourse().getId(), matchedCourse.getId()));
            if (!alreadyEnrolled) {
                enrollmentRepository.save(Enrollment.builder()
                        .student(student)
                        .course(matchedCourse)
                        .status("ACTIVE")
                        .progress(0)
                        .build());
            }
        }
    }

    public Course ensureCourseAndSubject(
            String rawCode,
            String rawName,
            int rawCredits,
            String department,
            String instructor,
            String room
    ) {
        if (courseRepository == null || subjectRepository == null) {
            return null;
        }
        String code = isBlank(rawCode) ? null : rawCode.trim().toUpperCase(Locale.ROOT);
        String name = isBlank(rawName) ? code : rawName.trim();
        if (isBlank(name)) {
            return null;
        }
        int credits = rawCredits <= 0 ? 3 : rawCredits;

        List<Subject> existingSubjects = subjectRepository.findAll();
        Subject matchedSubject = existingSubjects.stream()
                .filter(s -> (code != null && s.getCode() != null && s.getCode().equalsIgnoreCase(code))
                        || (s.getName() != null && s.getName().equalsIgnoreCase(name)))
                .findFirst()
                .orElse(null);

        Course course = matchedSubject != null ? matchedSubject.getCourse() : null;
        if (course == null) {
            course = courseRepository.findAll().stream()
                    .filter(c -> name.equalsIgnoreCase(c.getName())
                            || (code != null && c.getDescription() != null
                            && c.getDescription().toUpperCase(Locale.ROOT).contains(code)))
                    .findFirst()
                    .orElseGet(() -> courseRepository.save(Course.builder()
                            .name(name)
                            .instructor(isBlank(instructor) ? "Faculty" : instructor.trim())
                            .category(isBlank(department) ? "Core" : department.trim())
                            .complexity("Core")
                            .description((code == null ? "" : code + " · ") + credits + " Credits")
                            .rating(0.0f)
                            .studentsCount(0)
                            .build()));
        }

        if (matchedSubject == null) {
            subjectRepository.save(Subject.builder()
                    .name(name)
                    .code(code != null ? code : "CRS-" + course.getId())
                    .credit(credits)
                    .room(isBlank(room) ? "Campus" : room.trim())
                    .status("Optimal")
                    .course(course)
                    .build());
        } else {
            boolean dirty = false;
            if (matchedSubject.getCourse() == null) {
                matchedSubject.setCourse(course);
                dirty = true;
            }
            if (code != null && (isBlank(matchedSubject.getCode()) || matchedSubject.getCode().startsWith("CRS-"))) {
                matchedSubject.setCode(code);
                dirty = true;
            }
            if (matchedSubject.getCredit() == null || matchedSubject.getCredit() <= 0) {
                matchedSubject.setCredit(credits);
                dirty = true;
            }
            if (dirty) {
                subjectRepository.save(matchedSubject);
            }
        }
        return course;
    }

    private Student resolveStudentOptional(String identifier) {
        if (isBlank(identifier)) return null;
        String trimmed = identifier.trim();
        return studentRepository.findByInstitutionalId(trimmed)
                .or(() -> userRepository.findByUsername(trimmed).flatMap(studentRepository::findByUser))
                .orElse(null);
    }

    private void removeErpCourseArtifacts(Student student, CourseRegistration reg) {
        if (student == null) return;
        if (timeSlotRepository != null && reg.getCourseCode() != null) {
            String prefix = reg.getCourseCode() + " - ";
            timeSlotRepository.findByStudentId(student.getId()).stream()
                    .filter(ts -> ts.getTitle() != null && ts.getTitle().startsWith(prefix))
                    .forEach(timeSlotRepository::delete);
        }
        if (enrollmentRepository != null) {
            Course matchedCourse = resolveMatchingCourse(reg);
            if (matchedCourse != null) {
                enrollmentRepository.findByStudentId(student.getId()).stream()
                        .filter(e -> e.getCourse() != null && Objects.equals(e.getCourse().getId(), matchedCourse.getId()))
                        .forEach(enrollmentRepository::delete);
            }
        }
    }

    private Course resolveMatchingCourse(CourseRegistration reg) {
        if (reg == null) return null;
        if (subjectRepository != null) {
            for (Subject s : subjectRepository.findAll()) {
                if (s.getCourse() != null) {
                    if (reg.getCourseCode() != null && s.getCode() != null && s.getCode().equalsIgnoreCase(reg.getCourseCode())) {
                        return s.getCourse();
                    }
                    if (reg.getCourseName() != null && s.getName() != null && s.getName().equalsIgnoreCase(reg.getCourseName())) {
                        return s.getCourse();
                    }
                }
            }
        }
        if (courseRepository != null && reg.getCourseName() != null) {
            for (Course c : courseRepository.findAll()) {
                if (reg.getCourseName().equalsIgnoreCase(c.getName())) {
                    return c;
                }
            }
        }
        return null;
    }

    private boolean hasTermDemand(String username,String semester) {
        return termService==null || feeLedgerRepository.findByStudentIdOrderByCreatedAtDesc(username).stream()
                .anyMatch(l -> semester.equalsIgnoreCase(l.getSemester()));
    }

    private double computeOutstandingFeeDue(String studentUsername, Student student) {
        List<FeeLedger> ledgers = feeLedgerRepository == null
                ? List.of()
                : feeLedgerRepository.findByStudentIdOrderByCreatedAtDesc(studentUsername);
        double ledgerDue = ledgers.stream()
                .mapToDouble(l -> Math.max(0.0, l.getAmount() - l.getPaidAmount()))
                .sum();
        double profileDue = student == null || student.getFeeDue() == null ? 0.0 : Math.max(0.0, student.getFeeDue());
        return Math.max(ledgerDue, profileDue);
    }

    private Student resolveStudent(String identifier) {
        if (isBlank(identifier)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student ID or username is required.");
        }
        String trimmed = identifier.trim();
        Optional<Student> found = Optional.empty();
        if (trimmed.matches("^\\d+$")) {
            long numeric = Long.parseLong(trimmed);
            found = studentRepository.findById(numeric);
        }
        return found
                .or(() -> studentRepository.findByInstitutionalId(trimmed))
                .or(() -> userRepository.findByUsername(trimmed).flatMap(studentRepository::findByUser))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student record not found for " + trimmed));
    }

    private void assertFacultyOrAdminActive(User actor) {
        if (actor == null || (actor.getRole() != Role.FACULTY && actor.getRole() != Role.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Faculty or Admin can verify fees and deregister semester courses.");
        }
        if (!actor.isActive() || actor.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot manage semester course registration.");
        }
    }

    public StudentAccessOverview getScopedAccessOverview(String identifier, User actor) {
        Student student = resolveStudent(identifier);
        assertAdvisorScope(actor, student);
        return getAccessOverview(identifier);
    }

    private void assertAdvisorScope(User actor, Student student) {
        if (actor == null || !actor.isActive())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Inactive or missing account.");
        if (actor.getRole() == Role.ADMIN) return;
        if (actor.getRole() != Role.FACULTY || isBlank(actor.getDepartment()) ||
                !actor.getDepartment().equalsIgnoreCase(student.getBranch()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Student is outside your assigned academic scope.");
        if (dutyTagRepository != null) {
            boolean assigned = dutyTagRepository.findByUserUsernameAndActiveTrue(actor.getUsername()).stream()
                .filter(t -> t.getTagType() == DutyTagType.MENTOR && t.isCurrentlyActive(LocalDate.now()))
                .anyMatch(t -> student.getInstitutionalId().equalsIgnoreCase(t.getScopeRef()) ||
                    (student.getUser()!=null && student.getUser().getUsername().equalsIgnoreCase(t.getScopeRef())));
            if (!assigned) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Student is not assigned to you as advisor.");
        }
    }

    public boolean canReadStudent(User actor, Student student) {
        if (actor==null || !actor.isActive()) return false;
        if (actor.getRole()==Role.ADMIN) return true;
        if (actor.getRole()==Role.STUDENT)
            return student.getUser()!=null && actor.getUsername().equalsIgnoreCase(student.getUser().getUsername());
        if (actor.getRole()!=Role.FACULTY || isBlank(actor.getDepartment())
                || !actor.getDepartment().equalsIgnoreCase(student.getBranch())) return false;
        try { assertAdvisorScope(actor,student); return true; }
        catch (ResponseStatusException ex) {
            return registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(student.getInstitutionalId()).stream()
                    .anyMatch(r -> isSavedStatus(r.getStatus())&&actor.getUsername().equalsIgnoreCase(r.getFacultyUsername()));
        }
    }

    private List<String> availableSemesters() {
        if (termService == null) return AVAILABLE_SEMESTERS;
        return termService.list().stream().map(AcademicTerm::getCode).toList();
    }
    private int maxCredits(String code) {
        return termService == null ? MAX_SEMESTER_CREDITS : termService.list().stream().filter(t -> t.getCode().equals(code)).map(AcademicTerm::getMaxCredits).findFirst().orElse(MAX_SEMESTER_CREDITS);
    }
    private void assertRegistrationOpen(String code) {
        if (termService != null && !termService.registrationOpen(code))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"University registration window is closed.");
    }
    private void assertOfferingSetup(String code) {
        if (termService != null && termService.require(code).getState() != AcademicTerm.State.COURSE_OFFERING_OPEN)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Course offering configuration is closed.");
    }
    private boolean eligibleDepartment(User student, String dept) {
        return "All Departments".equalsIgnoreCase(dept) || "Core".equalsIgnoreCase(dept) ||
            (!isBlank(student.getDepartment()) && student.getDepartment().equalsIgnoreCase(dept));
    }
    static boolean scheduleClash(String daysA,String timeA,String slotA,String daysB,String timeB,String slotB) {
        try {
            var days = new HashSet<>(Arrays.asList(daysA.toUpperCase(Locale.ROOT).split("[, ]+")));
            if (Arrays.stream(daysB.toUpperCase(Locale.ROOT).split("[, ]+")).noneMatch(days::contains)) return false;
            String[] a=timeA.split("\\s*-\\s*"), b=timeB.split("\\s*-\\s*");
            var as=java.time.LocalTime.parse(a[0]); var ae=java.time.LocalTime.parse(a[1]);
            var bs=java.time.LocalTime.parse(b[0]); var be=java.time.LocalTime.parse(b[1]);
            return as.isBefore(be) && bs.isBefore(ae);
        } catch (RuntimeException ex) { return slotA!=null && slotA.equalsIgnoreCase(slotB); }
    }

    private static SlotDefinition findSlotDefinition(String slotCode) {
        if (isBlank(slotCode)) return null;
        return TIMETABLE_SLOTS.stream()
                .filter(s -> s.slotCode().equalsIgnoreCase(slotCode.trim()))
                .findFirst()
                .orElse(null);
    }

    // Student entry should open an actual registration window rather than a
    // newer draft term that may not accept registrations yet.
    private String normalizeStudentSemester(String raw) {
        if (termService == null) return normalizeSemester(raw);
        var terms = termService.list();
        if (!isBlank(raw)) {
            String requested = raw.trim().toUpperCase(Locale.ROOT);
            // Unknown or stale URL parameters cannot invent a term or open access.
            var known = terms.stream().filter(t -> requested.equalsIgnoreCase(t.getCode())).findFirst();
            if (known.isPresent()) return known.get().getCode();
        }
        LocalDateTime now = LocalDateTime.now();
        return terms.stream().filter(t -> t.registrationOpen(now))
            .map(AcademicTerm::getCode).findFirst()
            .orElseGet(() -> terms.isEmpty() ? "" : terms.get(0).getCode());
    }

    private String normalizeSemester(String raw) {
        if (!isBlank(raw)) return raw.trim().toUpperCase(Locale.ROOT);
        var terms = availableSemesters();
        return terms.isEmpty() ? "" : terms.get(0);
    }

    private static String normalizeMode(String raw) {
        if (isBlank(raw)) return DEFAULT_MODE;
        return REGISTRATION_MODES.stream()
                .filter(m -> m.equalsIgnoreCase(raw.trim()))
                .findFirst()
                .orElse(raw.trim());
    }

    private static SemesterCourseOffering offering(
            String semester,
            String mode,
            String code,
            String name,
            int credits,
            String ltp,
            String department,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            String instructor
    ) {
        return SemesterCourseOffering.builder()
                .semester(semester)
                .registrationMode(mode)
                .courseCode(code)
                .courseName(name)
                .credits(credits)
                .ltp(ltp)
                .department(department)
                .slotCode(slotCode)
                .dayPattern(dayPattern)
                .timeFrame(timeFrame)
                .room(room)
                .instructor(instructor)
                .active(true)
                .build();
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    public static boolean isSavedStatus(String status) {
        return status != null && SAVED_STATUSES.contains(status.trim().toUpperCase(Locale.ROOT));
    }

    public static String parseAcademicYear(String rawSemester) {
        if (isBlank(rawSemester)) return "";
        String upper = rawSemester.trim().toUpperCase(Locale.ROOT);
        if (upper.matches("^\\d{4}-\\d{4}.*")) {
            return upper.substring(0, 9);
        }
        if (upper.matches("^\\d{4}-\\d{2}.*")) {
            String startYear = upper.substring(0, 4);
            String century = startYear.substring(0, 2);
            String endTwo = upper.substring(5, 7);
            return startYear + "-" + century + endTwo;
        }
        return "";
    }

    public static String parseSemesterTerm(String rawSemester) {
        if (isBlank(rawSemester)) return "";
        String upper = rawSemester.trim().toUpperCase(Locale.ROOT);
        if (upper.contains("ODD")) return "Odd Sem";
        if (upper.contains("EVEN")) return "Even Sem";
        if (upper.contains("SUMMER")) return "Summer Term";
        return rawSemester.trim();
    }

    public static String normalizeAcademicYearParam(String rawYear) {
        if (isBlank(rawYear) || "ALL".equalsIgnoreCase(rawYear.trim())) {
            return AVAILABLE_ACADEMIC_YEARS.get(0);
        }
        String trimmed = rawYear.trim();
        if ("All Years".equalsIgnoreCase(trimmed)) return "All Years";
        if (trimmed.matches("^\\d{4}-\\d{2}$")) {
            return parseAcademicYear(trimmed);
        }
        return trimmed;
    }

    public static String normalizeSemesterTermParam(String rawTerm) {
        if (isBlank(rawTerm)) return AVAILABLE_SEMESTER_TERMS.get(0);
        String trimmed = rawTerm.trim();
        if ("All Semesters".equalsIgnoreCase(trimmed) || "ALL".equalsIgnoreCase(trimmed)) return "All Semesters";
        String upper = trimmed.toUpperCase(Locale.ROOT);
        if (upper.equals("ODD") || upper.equals("ODD SEM") || upper.equals("ODD SEMESTER")) return "Odd Sem";
        if (upper.equals("EVEN") || upper.equals("EVEN SEM") || upper.equals("EVEN SEMESTER")) return "Even Sem";
        if (upper.equals("SUMMER") || upper.equals("SUMMER TERM")) return "Summer Term";
        return trimmed;
    }

    public static String resolveCanonicalSemester(String academicYear, String semesterTerm) {
        if (!isBlank(semesterTerm) && semesterTerm.trim().matches("^\\d{4}-\\d{2,4}\\s+.*")) {
            return semesterTerm.trim().toUpperCase(Locale.ROOT);
        }
        if (isBlank(academicYear) || "All Years".equalsIgnoreCase(academicYear)
                || isBlank(semesterTerm) || "All Semesters".equalsIgnoreCase(semesterTerm)) {
            return null;
        }
        String normYear = normalizeAcademicYearParam(academicYear);
        String shortYear = normYear.matches("^\\d{4}-\\d{4}$")
                ? normYear.substring(0, 4) + "-" + normYear.substring(7, 9)
                : normYear;
        String upperTerm = semesterTerm.trim().toUpperCase(Locale.ROOT);
        String termCode = upperTerm.contains("EVEN") ? "EVEN"
                : (upperTerm.contains("SUMMER") ? "SUMMER" : "ODD");
        return (shortYear + " " + termCode).toUpperCase(Locale.ROOT);
    }

    public static boolean matchesYearAndSemester(String targetSemester, String academicYear, String semesterTerm) {
        boolean filterAllYears = isBlank(academicYear) || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean filterAllTerms = isBlank(semesterTerm) || "All Semesters".equalsIgnoreCase(semesterTerm.trim());

        if (!filterAllTerms && semesterTerm.trim().matches("^\\d{4}-\\d{2,4}\\s+.*")) {
            return targetSemester != null && targetSemester.trim().equalsIgnoreCase(semesterTerm.trim());
        }
        if (filterAllYears && filterAllTerms) {
            return true;
        }
        if (isBlank(targetSemester)) {
            return false;
        }
        if (!filterAllYears) {
            String targetYear = parseAcademicYear(targetSemester);
            String wantedYear = normalizeAcademicYearParam(academicYear);
            if (!wantedYear.equalsIgnoreCase(targetYear)) {
                return false;
            }
        }
        if (!filterAllTerms) {
            String targetTerm = parseSemesterTerm(targetSemester);
            String wantedTerm = normalizeSemesterTermParam(semesterTerm);
            return wantedTerm.equalsIgnoreCase(targetTerm);
        }
        return true;
    }

    public record SlotDefinition(String slotCode, String timeFrame, String dayPattern) {}

    public record SectionOption(
            Long id,
            String sectionCode,
            String facultyUsername,
            String facultyName,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            int capacity,
            int enrolledCount
    ) {}

    public record OfferingView(
            Long id,
            String semester,
            String registrationMode,
            String courseCode,
            String courseName,
            int credits,
            String ltp,
            String department,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            String instructor,
            boolean alreadyRegistered,
            List<SectionOption> sections
    ) {
        public static OfferingView from(SemesterCourseOffering o, boolean alreadyRegistered, List<SectionOption> sections) {
            return new OfferingView(
                    o.getId(), o.getSemester(), o.getRegistrationMode(),
                    o.getCourseCode(), o.getCourseName(), o.getCredits(),
                    o.getLtp(), o.getDepartment(), o.getSlotCode(), o.getDayPattern(),
                    o.getTimeFrame(), o.getRoom(), o.getInstructor(), alreadyRegistered,
                    sections == null ? List.of() : sections
            );
        }
    }

    public record FacultyOption(String username, String name, String department) {}
    public record SectionDirectoryResponse(List<CourseSection> sections, List<FacultyOption> facultyList) {}
    public record AssignSectionRequest(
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
            Integer capacity
    ) {}

    public record SemesterAccessItem(
            String semester,
            boolean accessGranted,
            boolean registrationSaved,
            LocalDateTime savedAt,
            long registeredCourseCount,
            String grantedBy,
            LocalDateTime grantedAt,
            String remarks,
            String revokedBy,
            LocalDateTime revokedAt
    ) {}

    public record StudentAccessOverview(
            Long studentId,
            String studentUsername,
            String studentName,
            String department,
            double outstandingFeeDue,
            boolean feesCleared,
            List<SemesterAccessItem> semesters,
            List<CourseRegistration> registrations
    ) {}

    public record StudentWorkspaceResponse(
            String semester,
            List<String> availableSemesters,
            String mode,
            String studentUsername,
            String studentName,
            String department,
            double outstandingFeeDue,
            boolean feesCleared,
            boolean termConfigured,
            boolean feeDemandGenerated,
            boolean registrationWindowOpen,
            boolean accessGranted,
            boolean registrationSaved,
            LocalDateTime savedAt,
            boolean contentVisible,
            boolean canModify,
            boolean canSave,
            String grantedBy,
            LocalDateTime grantedAt,
            List<String> lockReasons,
            int totalCredits,
            int maxCredits,
            List<SlotDefinition> timetableSlots,
            List<OfferingView> offerings,
            List<CourseRegistration> registrations
    ) {}

    public record RegisterCourseRequest(
            String semester,
            String registrationMode,
            String courseCode,
            String courseName,
            int credits,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String sectionCode
    ) {}

    public record CreateOfferingRequest(
            String semester,
            String registrationMode,
            String courseCode,
            String courseName,
            int credits,
            String ltp,
            String department,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            String instructor
    ) {}

    public record TimetableWorkspaceResponse(
            String academicYear,
            String semesterTerm,
            String resolvedSemester,
            List<String> availableAcademicYears,
            List<String> availableSemesters,
            String studentUsername,
            String studentName,
            boolean accessGranted,
            boolean registrationSaved,
            LocalDateTime savedAt,
            int totalCredits,
            List<SlotDefinition> timetableSlots,
            List<CourseRegistration> savedCourses
    ) {}
}
