package com.nexus.backend.controller;

import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.academic.SemesterCourseOffering;
import com.nexus.backend.academic.SemesterCourseOfferingRepository;
import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/lms")
@CrossOrigin(origins = "*")
public class LMSController {
    private final CourseRepository courseRepository;
    private final SubjectRepository subjectRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final AssignmentRepository assignmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarkRepository markRepository;
    private final CourseMaterialRepository materialRepository;
    private final PermissionMatrixService permissionService;
    private final Path uploadDir;

    @Autowired(required = false)
    private SemesterCourseRegistrationService registrationService;
    @Autowired(required = false)
    private CourseRegistrationRepository registrationRepository;
    @Autowired(required = false)
    private SemesterCourseOfferingRepository offeringRepository;

    public LMSController(
            CourseRepository courseRepository,
            SubjectRepository subjectRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            AssignmentRepository assignmentRepository,
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            CourseMaterialRepository materialRepository,
            PermissionMatrixService permissionService,
            @Value("${app.upload.dir:uploads/materials}") String uploadDir
    ) {
        this.courseRepository = courseRepository;
        this.subjectRepository = subjectRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.assignmentRepository = assignmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.markRepository = markRepository;
        this.materialRepository = materialRepository;
        this.permissionService = permissionService;
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    // ---- Courses ----
    @GetMapping("/courses")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<CourseSummary> getAllCourses(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (registrationService != null) {
            registrationService.syncOfferingsAndSavedRegistrationsToErp();
        }
        boolean hasFilter = (academicYear != null && !academicYear.isBlank() && !"All Years".equalsIgnoreCase(academicYear.trim()))
                || (semester != null && !semester.isBlank() && !"All Semesters".equalsIgnoreCase(semester.trim()));

        List<Subject> allSubjects = subjectRepository.findAll();
        java.util.Map<Long, Subject> subjectByCourseId = new java.util.HashMap<>();
        for (Subject s : allSubjects) {
            if (s.getCourse() != null && s.getCourse().getId() != null) {
                subjectByCourseId.putIfAbsent(s.getCourse().getId(), s);
            }
        }

        List<SemesterCourseOffering> offerings = offeringRepository == null ? List.of() : offeringRepository.findAll();
        String callerUsername = userDetails == null ? null : userDetails.getUsername();
        List<CourseRegistration> callerRegs = (callerUsername != null && registrationRepository != null)
                ? registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(callerUsername)
                : List.of();

        java.util.List<CourseSummary> results = new java.util.ArrayList<>();
        for (Course course : courseRepository.findAll()) {
            Subject subj = subjectByCourseId.get(course.getId());
            String code = subj != null ? subj.getCode() : "CRS-" + course.getId();
            int credits = (subj != null && subj.getCredit() != null && subj.getCredit() > 0) ? subj.getCredit() : 3;

            List<SemesterCourseOffering> matchingOfferings = offerings.stream()
                    .filter(o -> (code != null && o.getCourseCode() != null && o.getCourseCode().equalsIgnoreCase(code))
                            || (course.getName() != null && o.getCourseName() != null && o.getCourseName().equalsIgnoreCase(course.getName())))
                    .toList();

            SemesterCourseOffering chosenOffering = hasFilter
                    ? matchingOfferings.stream()
                            .filter(o -> SemesterCourseRegistrationService.matchesYearAndSemester(o.getSemester(), academicYear, semester))
                            .findFirst()
                            .orElse(null)
                    : (matchingOfferings.isEmpty() ? null : matchingOfferings.get(0));

            CourseRegistration chosenReg = callerRegs.stream()
                    .filter(r -> !hasFilter || SemesterCourseRegistrationService.matchesYearAndSemester(r.getSemester(), academicYear, semester))
                    .filter(r -> (code != null && r.getCourseCode() != null && r.getCourseCode().equalsIgnoreCase(code))
                            || (course.getName() != null && r.getCourseName() != null && r.getCourseName().equalsIgnoreCase(course.getName())))
                    .findFirst()
                    .orElse(null);

            if (hasFilter && chosenOffering == null && chosenReg == null) {
                continue;
            }

            String effectiveSem = chosenReg != null ? chosenReg.getSemester()
                    : (chosenOffering != null ? chosenOffering.getSemester() : null);
            results.add(new CourseSummary(
                    course.getId(),
                    course.getName(),
                    course.getInstructor(),
                    course.getCategory(),
                    course.getDescription(),
                    code,
                    chosenReg != null ? chosenReg.getCredits() : (chosenOffering != null ? chosenOffering.getCredits() : credits),
                    effectiveSem,
                    effectiveSem != null ? SemesterCourseRegistrationService.parseAcademicYear(effectiveSem) : null,
                    effectiveSem != null ? SemesterCourseRegistrationService.parseSemesterTerm(effectiveSem) : null,
                    chosenReg != null ? chosenReg.getSlotCode() : (chosenOffering != null ? chosenOffering.getSlotCode() : null),
                    chosenReg != null ? chosenReg.getDayPattern() : (chosenOffering != null ? chosenOffering.getDayPattern() : null),
                    chosenReg != null ? chosenReg.getTimeFrame() : (chosenOffering != null ? chosenOffering.getTimeFrame() : null),
                    chosenReg != null ? chosenReg.getRoom() : (subj != null ? subj.getRoom() : (chosenOffering != null ? chosenOffering.getRoom() : null)),
                    chosenOffering != null ? chosenOffering.getLtp() : "3-0-0",
                    chosenReg != null,
                    chosenReg != null ? chosenReg.getStatus() : null
            ));
        }
        return results;
    }

    @PostMapping("/courses")
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.CREATE)
    public CourseSummary createCourse(@RequestBody CourseWriteRequest req, @AuthenticationPrincipal UserDetails userDetails) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course name is required.");
        }
        User actor = getActor(userDetails);
        if(req.description()==null||req.description().isBlank()||req.category()==null||req.category().isBlank()||req.complexity()==null||req.complexity().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Course description, department and level are required.");
        if(courseRepository.findAll().stream().anyMatch(c->req.name().trim().equalsIgnoreCase(c.getName())))
            throw new ResponseStatusException(HttpStatus.CONFLICT,"A course with that name already exists.");
        if(actor.getRole()==Role.FACULTY&&!req.category().trim().equalsIgnoreCase(actor.getDepartment()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Create courses only for your own department.");
        String instructor = actor.getRole()==Role.FACULTY?actor.getName():(req.instructor()==null||req.instructor().isBlank()?actor.getName():req.instructor().trim());
        Course saved = courseRepository.save(Course.builder()
                .name(req.name().trim())
                .instructor(instructor)
                .ownerUsername(actor.getUsername())
                .category(req.category())
                .complexity(req.complexity())
                .description(req.description())
                .rating(0.0f)
                .studentsCount(0)
                .build());
        String subjCode = "CRS-" + saved.getId();
        subjectRepository.save(Subject.builder()
                .name(saved.getName())
                .code(subjCode)
                .course(saved)
                .credit(3)
                .status("Optimal")
                .build());
        return CourseSummary.basic(saved.getId(), saved.getName(), saved.getInstructor(), saved.getCategory(), saved.getDescription(), subjCode, 3);
    }

    @PutMapping("/courses/{id}")
    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public CourseSummary updateCourse(@PathVariable Long id, @RequestBody CourseWriteRequest req,@AuthenticationPrincipal UserDetails userDetails) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
        User actor=getActor(userDetails);
        if(actor.getRole()!=Role.ADMIN){
            if(course.getOwnerUsername()==null||!actor.getUsername().equalsIgnoreCase(course.getOwnerUsername()))
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Faculty may only update their own course records.");
            if(req.category()!=null&&!req.category().trim().equalsIgnoreCase(actor.getDepartment()))
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Cannot transfer a course to another department.");
            if(req.instructor()!=null&&!req.instructor().equalsIgnoreCase(actor.getName()))
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Cannot change the assigned instructor.");
        }
        if (req.name() != null && !req.name().isBlank()) course.setName(req.name().trim());
        if (req.instructor() != null) course.setInstructor(req.instructor().trim());
        if (req.category() != null) course.setCategory(req.category().trim());
        if (req.complexity() != null) course.setComplexity(req.complexity().trim());
        if (req.description() != null) course.setDescription(req.description().trim());
        Course saved = courseRepository.save(course);
        for (Subject s : subjectRepository.findByCourseId(saved.getId())) {
            if (s.getCode() != null && s.getCode().equals("CRS-" + saved.getId())) {
                s.setName(saved.getName());
                subjectRepository.save(s);
            }
        }
        return CourseSummary.basic(saved.getId(), saved.getName(), saved.getInstructor(), saved.getCategory(), saved.getDescription(), "CRS-" + saved.getId(), 3);
    }

    @DeleteMapping("/courses/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.DELETE)
    @Transactional
    public void deleteCourse(@PathVariable Long id) {
        for (Subject s : subjectRepository.findByCourseId(id)) {
            for (Mark m : markRepository.findBySubjectId(s.getId())) {
                m.setSubject(null);
                markRepository.save(m);
            }
            for (Attendance a : attendanceRepository.findBySubjectId(s.getId())) {
                a.setSubject(null);
                attendanceRepository.save(a);
            }
        }
        subjectRepository.deleteByCourseId(id);
        enrollmentRepository.deleteByCourseId(id);
        courseRepository.deleteById(id);
    }

    // ---- Course Materials (Faculty/Admin Upload & Edit; Student View & Download) ----
    @GetMapping("/materials")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.VIEW)
    public List<CourseMaterialView> listMaterials(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        List<CourseMaterial> list = courseId != null
                ? materialRepository.findByCourseIdOrderByCreatedAtDesc(courseId)
                : materialRepository.findAllByOrderByCreatedAtDesc();
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        return list.stream()
                .filter(m -> {
                    if (allY && allS) return true;
                    String rowSem = m.getSemester() != null && !m.getSemester().isBlank() ? m.getSemester() : "2026-27 ODD";
                    return SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
                })
                .map(CourseMaterialView::from)
                .toList();
    }

    @PostMapping(value = "/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.UPLOAD)
    public CourseMaterialView uploadMaterial(
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "materialType", defaultValue = "NOTES") String materialType,
            @RequestParam(value = "courseId", required = false) Long courseId,
            @RequestParam(value = "semester", required = false) String semester,
            @RequestParam(value = "externalUrl", required = false) String externalUrl,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (title == null || title.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Material title is required.");
        }
        Course course = courseId == null ? null : courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected course not found."));

        String originalName = null;
        String storedName = null;
        String contentType = null;
        Long fileSize = null;

        if (file != null && !file.isEmpty()) {
            try {
                Files.createDirectories(uploadDir);
                originalName = Path.of(Objects.requireNonNullElse(file.getOriginalFilename(), "material")).getFileName().toString();
                String ext = "";
                int dot = originalName.lastIndexOf('.');
                if (dot >= 0 && dot < originalName.length() - 1) {
                    ext = originalName.substring(dot).replaceAll("[^a-zA-Z0-9.]", "");
                }
                storedName = UUID.randomUUID() + ext;
                Path target = uploadDir.resolve(storedName).normalize();
                if (!target.startsWith(uploadDir)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path.");
                }
                Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
                contentType = file.getContentType();
                fileSize = file.getSize();
            } catch (IOException ex) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file.");
            }
        }

        LocalDateTime now = LocalDateTime.now();
        CourseMaterial saved = materialRepository.save(CourseMaterial.builder()
                .course(course)
                .title(title.trim())
                .description(description == null ? "" : description.trim())
                .materialType(materialType.toUpperCase())
                .semester(semester == null || semester.isBlank() ? "2026-27 ODD" : semester.trim().toUpperCase())
                .externalUrl(externalUrl == null || externalUrl.isBlank() ? null : externalUrl.trim())
                .originalFileName(originalName)
                .storedFileName(storedName)
                .contentType(contentType)
                .fileSize(fileSize)
                .uploadedBy(userDetails.getUsername())
                .createdAt(now)
                .updatedAt(now)
                .build());
        return CourseMaterialView.from(saved);
    }

    @PutMapping("/materials/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.EDIT)
    public CourseMaterialView updateMaterial(@PathVariable Long id, @RequestBody MaterialUpdateRequest req) {
        CourseMaterial mat = materialRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Material not found."));
        if (req.title() != null && !req.title().isBlank()) mat.setTitle(req.title().trim());
        if (req.description() != null) mat.setDescription(req.description().trim());
        if (req.materialType() != null && !req.materialType().isBlank()) mat.setMaterialType(req.materialType().toUpperCase());
        if (req.semester() != null && !req.semester().isBlank()) mat.setSemester(req.semester().trim().toUpperCase());
        if (req.externalUrl() != null) mat.setExternalUrl(req.externalUrl().isBlank() ? null : req.externalUrl().trim());
        if (req.courseId() != null) {
            mat.setCourse(courseRepository.findById(req.courseId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course not found.")));
        }
        mat.setUpdatedAt(LocalDateTime.now());
        return CourseMaterialView.from(materialRepository.save(mat));
    }

    @DeleteMapping("/materials/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.DELETE)
    public void deleteMaterial(@PathVariable Long id) {
        CourseMaterial mat = materialRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Material not found."));
        if (mat.getStoredFileName() != null) {
            try {
                Path target = uploadDir.resolve(mat.getStoredFileName()).normalize();
                if (target.startsWith(uploadDir)) Files.deleteIfExists(target);
            } catch (IOException ignored) { }
        }
        materialRepository.delete(mat);
    }

    @GetMapping("/materials/{id}/download")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.VIEW)
    public ResponseEntity<Resource> downloadMaterial(@PathVariable Long id) {
        CourseMaterial mat = materialRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Material not found."));
        if (mat.getStoredFileName() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This material does not have an attached file.");
        }
        try {
            Path target = uploadDir.resolve(mat.getStoredFileName()).normalize();
            if (!target.startsWith(uploadDir) || !Files.exists(target)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found on disk.");
            }
            Resource resource = new UrlResource(target.toUri());
            String contentType = mat.getContentType() != null ? mat.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;
            String downloadName = mat.getOriginalFileName() != null ? mat.getOriginalFileName() : mat.getStoredFileName();
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloadName.replace("\"", "") + "\"")
                    .body(resource);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to read file.");
        }
    }

    // ---- Assignments CRUD ----
    @GetMapping("/assignments")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.VIEW)
    public List<AssignmentResponse> listAllAssignments(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester
    ) {
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        return assignmentRepository.findAll().stream()
                .filter(a->a.getSectionCode()==null)
                .filter(a -> {
                    if (allY && allS) return true;
                    String rowSem = a.getSemester() != null && !a.getSemester().isBlank() ? a.getSemester() : "2026-27 ODD";
                    return SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
                })
                .map(this::toAssignmentResponse)
                .toList();
    }

    @PostMapping("/assignments")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.CREATE)
    public AssignmentResponse createAssignment(@RequestBody AssignmentWriteRequest req) {
        if (req == null || req.title() == null || req.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignment title is required.");
        }
        Course course = req.courseId() == null ? null : courseRepository.findById(req.courseId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course not found."));
        Assignment saved = assignmentRepository.save(Assignment.builder()
                .title(req.title().trim())
                .description(req.description())
                .deadline(req.deadline() == null ? LocalDateTime.now().plusDays(7) : req.deadline())
                .priority(req.priority() == null ? "Medium" : req.priority())
                .status(req.status() == null ? "ACTIVE" : req.status())
                .semester(req.semester() == null || req.semester().isBlank() ? "2026-27 ODD" : req.semester().trim().toUpperCase())
                .course(course)
                .build());
        return toAssignmentResponse(saved);
    }

    @PutMapping("/assignments/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.EDIT)
    public AssignmentResponse updateAssignment(@PathVariable Long id, @RequestBody AssignmentWriteRequest req) {
        Assignment a = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignment not found."));
        if(a.getSectionCode()!=null)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Use the managed assignment workspace.");
        if (req.title() != null && !req.title().isBlank()) a.setTitle(req.title().trim());
        if (req.description() != null) a.setDescription(req.description());
        if (req.deadline() != null) a.setDeadline(req.deadline());
        if (req.priority() != null) a.setPriority(req.priority());
        if (req.status() != null) a.setStatus(req.status());
        if (req.semester() != null && !req.semester().isBlank()) a.setSemester(req.semester().trim().toUpperCase());
        if (req.courseId() != null) {
            a.setCourse(courseRepository.findById(req.courseId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course not found.")));
        }
        return toAssignmentResponse(assignmentRepository.save(a));
    }

    @DeleteMapping("/assignments/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.DELETE)
    public void deleteAssignment(@PathVariable Long id) {
        var assignment=assignmentRepository.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        if(assignment.getSectionCode()!=null)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Managed assignments retain their grading history.");
        assignmentRepository.deleteById(id);
    }

    // ---- Student & Admin Enrollment Views ----
    @GetMapping("/student/{studentId}/enrollments")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public List<EnrollmentSummary> getStudentEnrollments(
            @PathVariable Long studentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getActor(userDetails);
        if (!permissionService.hasPermission(actor, ErpModule.CURRICULUM, PermissionAction.VIEW)
                && actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Not authorized to view enrollments.");
        }
        return enrollmentRepository.findByStudentId(studentId).stream()
                .map(this::toEnrollmentSummary)
                .toList();
    }

    @GetMapping("/my-courses/{studentId}")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<CourseEnrollmentResponse> getMyCourses(
            @PathVariable String studentId,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (registrationService != null) {
            registrationService.syncOfferingsAndSavedRegistrationsToErp();
        }
        Student student = getCurrentStudent(studentId, userDetails);
        String studentUsername = student.getUser() != null ? student.getUser().getUsername() : studentId;
        boolean hasFilter = (academicYear != null && !academicYear.isBlank() && !"All Years".equalsIgnoreCase(academicYear.trim()))
                || (semester != null && !semester.isBlank() && !"All Semesters".equalsIgnoreCase(semester.trim()));

        List<Subject> allSubjects = subjectRepository.findAll();
        java.util.Map<Long, Subject> subjectByCourseId = new java.util.HashMap<>();
        java.util.Map<String, Subject> subjectByCode = new java.util.HashMap<>();
        for (Subject s : allSubjects) {
            if (s.getCourse() != null && s.getCourse().getId() != null) {
                subjectByCourseId.putIfAbsent(s.getCourse().getId(), s);
            }
            if (s.getCode() != null) {
                subjectByCode.putIfAbsent(s.getCode().toUpperCase(java.util.Locale.ROOT), s);
            }
        }

        List<CourseRegistration> savedRegs = registrationRepository == null
                ? List.of()
                : registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(studentUsername).stream()
                        .filter(r -> SemesterCourseRegistrationService.isSavedStatus(r.getStatus()))
                        .toList();

        java.util.List<CourseEnrollmentResponse> response = new java.util.ArrayList<>();
        java.util.Set<Long> includedCourseIds = new java.util.HashSet<>();

        for (CourseRegistration reg : savedRegs) {
            if (hasFilter && !SemesterCourseRegistrationService.matchesYearAndSemester(reg.getSemester(), academicYear, semester)) {
                continue;
            }
            Subject matchedSubj = reg.getCourseCode() == null
                    ? null
                    : subjectByCode.get(reg.getCourseCode().toUpperCase(java.util.Locale.ROOT));
            Course course = matchedSubj != null ? matchedSubj.getCourse() : null;
            if (course == null && registrationService != null) {
                course = registrationService.ensureCourseAndSubject(
                        reg.getCourseCode(), reg.getCourseName(), reg.getCredits(), "Core", reg.getInstructor(), reg.getRoom());
            }
            Long cid = course != null ? course.getId() : reg.getId();
            if (course != null) includedCourseIds.add(course.getId());
            response.add(new CourseEnrollmentResponse(
                    cid,
                    reg.getCourseName() != null ? reg.getCourseName() : (course != null ? course.getName() : reg.getCourseCode()),
                    reg.getInstructor() != null ? reg.getInstructor() : (course != null ? course.getInstructor() : "Faculty"),
                    0,
                    "SAVED",
                    reg.getCourseCode(),
                    reg.getCredits(),
                    reg.getSemester(),
                    SemesterCourseRegistrationService.parseAcademicYear(reg.getSemester()),
                    SemesterCourseRegistrationService.parseSemesterTerm(reg.getSemester()),
                    reg.getSlotCode(),
                    reg.getDayPattern(),
                    reg.getTimeFrame(),
                    reg.getRoom(),
                    course != null ? course.getCategory() : "Core",
                    reg.getSectionCode(),
                    reg.getFacultyUsername()
            ));
        }

        if (!hasFilter) {
            for (Enrollment enrollment : enrollmentRepository.findByStudentId(student.getId())) {
                if (enrollment.getCourse() == null || includedCourseIds.contains(enrollment.getCourse().getId())) {
                    continue;
                }
                Course c = enrollment.getCourse();
                Subject s = subjectByCourseId.get(c.getId());
                response.add(new CourseEnrollmentResponse(
                        c.getId(),
                        c.getName(),
                        c.getInstructor(),
                        enrollment.getProgress(),
                        enrollment.getStatus(),
                        s != null ? s.getCode() : "CRS-" + c.getId(),
                        s != null && s.getCredit() != null ? s.getCredit() : 3,
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        s != null ? s.getRoom() : null,
                        c.getCategory(),
                        null,
                        null
                ));
            }
        }
        return response;
    }

    @GetMapping("/assignments/{studentId}")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public List<AssignmentResponse> getAssignments(
            @PathVariable String studentId,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getCurrentStudent(studentId, userDetails);
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        List<Long> enrolledCourseIds = enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(enrollment -> enrollment.getCourse().getId())
                .toList();
        return assignmentRepository.findAll().stream()
                .filter(a->a.getSectionCode()==null && "ACTIVE".equalsIgnoreCase(a.getStatus()))
                .filter(assignment -> assignment.getCourse() == null
                        || enrolledCourseIds.isEmpty()
                        || enrolledCourseIds.contains(assignment.getCourse().getId()))
                .filter(assignment -> {
                    if (allY && allS) return true;
                    String rowSem = assignment.getSemester() != null && !assignment.getSemester().isBlank()
                            ? assignment.getSemester() : "2026-27 ODD";
                    return SemesterCourseRegistrationService.matchesYearAndSemester(rowSem, academicYear, semester);
                })
                .map(this::toAssignmentResponse)
                .toList();
    }

    @GetMapping("/assignments/{studentId}/{assignmentId}")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public AssignmentResponse getAssignment(
            @PathVariable String studentId,
            @PathVariable long assignmentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        getCurrentStudent(studentId, userDetails);
        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignment not found."));
        if(assignment.getSectionCode()!=null)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Use the managed assignment workspace.");
        return toAssignmentResponse(assignment);
    }

    @GetMapping("/attendance/{studentId}")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public List<AttendanceResponse> getAttendance(
            @PathVariable String studentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getCurrentStudent(studentId, userDetails);
        return attendanceRepository.findByStudentId(student.getId()).stream()
                .map(this::toAttendanceResponse)
                .toList();
    }

    private User getActor(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    private Student getCurrentStudent(String requestedUsername, UserDetails userDetails) {
        User actor = getActor(userDetails);
        if (actor.getRole() == Role.STUDENT && !Objects.equals(requestedUsername, userDetails.getUsername())) {
            throw new AccessDeniedException("Students can only access their own records.");
        }
        User target = userRepository.findByUsername(requestedUsername)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return studentRepository.findByUser(target)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student profile not found."));
    }

    private EnrollmentSummary toEnrollmentSummary(Enrollment enrollment) {
        return new EnrollmentSummary(
                enrollment.getId(),
                enrollment.getCourse() == null ? null : enrollment.getCourse().getId(),
                enrollment.getCourse() == null ? null : enrollment.getCourse().getName(),
                enrollment.getEnrollmentDate(),
                enrollment.getProgress(),
                enrollment.getStatus()
        );
    }

    private AssignmentResponse toAssignmentResponse(Assignment assignment) {
        return new AssignmentResponse(
                assignment.getId(),
                assignment.getTitle(),
                assignment.getDescription(),
                assignment.getCourse() == null ? null : assignment.getCourse().getName(),
                assignment.getPriority(),
                assignment.getDeadline(),
                assignment.getStatus(),
                assignment.getSemester()
        );
    }

    private AttendanceResponse toAttendanceResponse(Attendance attendance) {
        return new AttendanceResponse(
                attendance.getId(),
                attendance.getSubject() == null ? null : attendance.getSubject().getName(),
                attendance.getStatus() == null ? null : attendance.getStatus().name(),
                attendance.getDate()
        );
    }

    public record CourseSummary(
            Long id,
            String name,
            String instructor,
            String category,
            String description,
            String courseCode,
            Integer credits,
            String semester,
            String academicYear,
            String semesterTerm,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            String ltp,
            boolean registeredByCurrentStudent,
            String registrationStatus
    ) {
        static CourseSummary basic(Long id, String name, String instructor, String category, String description, String courseCode, Integer credits) {
            return new CourseSummary(id, name, instructor, category, description, courseCode, credits,
                    null, null, null, null, null, null, null, "3-0-0", false, null);
        }
    }
    public record CourseWriteRequest(String name, String instructor, String category, String complexity, String description) {}
    public record MaterialUpdateRequest(String title, String description, String materialType, String externalUrl, Long courseId, String semester) {}
    public record AssignmentWriteRequest(String title, String description, LocalDateTime deadline, String priority, String status, Long courseId, String semester) {}

    public record CourseMaterialView(
            Long id,
            Long courseId,
            String courseName,
            String title,
            String description,
            String materialType,
            String externalUrl,
            String originalFileName,
            Long fileSize,
            boolean hasFile,
            String uploadedBy,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            String semester
    ) {
        static CourseMaterialView from(CourseMaterial m) {
            return new CourseMaterialView(
                    m.getId(),
                    m.getCourse() == null ? null : m.getCourse().getId(),
                    m.getCourse() == null ? null : m.getCourse().getName(),
                    m.getTitle(),
                    m.getDescription(),
                    m.getMaterialType(),
                    m.getExternalUrl(),
                    m.getOriginalFileName(),
                    m.getFileSize(),
                    m.getStoredFileName() != null,
                    m.getUploadedBy(),
                    m.getCreatedAt(),
                    m.getUpdatedAt(),
                    m.getSemester()
            );
        }
    }

    public record EnrollmentSummary(Long id, Long courseId, String courseName, LocalDateTime enrollmentDate, Integer progress, String status) {}
    public record CourseEnrollmentResponse(
            Long id,
            String name,
            String instructor,
            Integer progress,
            String status,
            String courseCode,
            Integer credits,
            String semester,
            String academicYear,
            String semesterTerm,
            String slotCode,
            String dayPattern,
            String timeFrame,
            String room,
            String category,
            String sectionCode,
            String facultyUsername
    ) {}
    public record AssignmentResponse(Long id, String title, String description, String course, String priority, LocalDateTime deadline, String status, String semester) {}
    public record AttendanceResponse(Long id, String subject, String status, LocalDate date) {}
}
