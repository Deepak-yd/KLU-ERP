package com.nexus.backend.controller;

import com.nexus.backend.model.*;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.*;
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
    public List<CourseSummary> getAllCourses() {
        return courseRepository.findAll().stream()
                .map(course -> new CourseSummary(course.getId(), course.getName(), course.getInstructor(),
                        course.getCategory(), course.getDescription()))
                .toList();
    }

    @PostMapping("/courses")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.CREATE)
    public CourseSummary createCourse(@RequestBody CourseWriteRequest req, @AuthenticationPrincipal UserDetails userDetails) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course name is required.");
        }
        User actor = getActor(userDetails);
        String instructor = (req.instructor() == null || req.instructor().isBlank()) ? actor.getName() : req.instructor().trim();
        Course saved = courseRepository.save(Course.builder()
                .name(req.name().trim())
                .instructor(instructor)
                .category(req.category())
                .complexity(req.complexity())
                .description(req.description())
                .rating(0.0f)
                .studentsCount(0)
                .build());
        subjectRepository.save(Subject.builder()
                .name(saved.getName())
                .code("CRS-" + saved.getId())
                .course(saved)
                .credit(3)
                .status("Optimal")
                .build());
        return new CourseSummary(saved.getId(), saved.getName(), saved.getInstructor(), saved.getCategory(), saved.getDescription());
    }

    @PutMapping("/courses/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public CourseSummary updateCourse(@PathVariable Long id, @RequestBody CourseWriteRequest req) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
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
        return new CourseSummary(saved.getId(), saved.getName(), saved.getInstructor(), saved.getCategory(), saved.getDescription());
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
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        List<CourseMaterial> list = courseId != null
                ? materialRepository.findByCourseIdOrderByCreatedAtDesc(courseId)
                : materialRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(CourseMaterialView::from).toList();
    }

    @PostMapping(value = "/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LMS, action = PermissionAction.UPLOAD)
    public CourseMaterialView uploadMaterial(
            @RequestParam("title") String title,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "materialType", defaultValue = "NOTES") String materialType,
            @RequestParam(value = "courseId", required = false) Long courseId,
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
    public List<AssignmentResponse> listAllAssignments() {
        return assignmentRepository.findAll().stream().map(this::toAssignmentResponse).toList();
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
        if (req.title() != null && !req.title().isBlank()) a.setTitle(req.title().trim());
        if (req.description() != null) a.setDescription(req.description());
        if (req.deadline() != null) a.setDeadline(req.deadline());
        if (req.priority() != null) a.setPriority(req.priority());
        if (req.status() != null) a.setStatus(req.status());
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
    @Transactional(readOnly = true)
    public List<CourseEnrollmentResponse> getMyCourses(
            @PathVariable String studentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getCurrentStudent(studentId, userDetails);
        return enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(enrollment -> new CourseEnrollmentResponse(
                        enrollment.getCourse().getId(),
                        enrollment.getCourse().getName(),
                        enrollment.getCourse().getInstructor(),
                        enrollment.getProgress(),
                        enrollment.getStatus()
                ))
                .toList();
    }

    @GetMapping("/assignments/{studentId}")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public List<AssignmentResponse> getAssignments(
            @PathVariable String studentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        Student student = getCurrentStudent(studentId, userDetails);
        List<Long> enrolledCourseIds = enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(enrollment -> enrollment.getCourse().getId())
                .toList();
        return assignmentRepository.findAll().stream()
                .filter(assignment -> assignment.getCourse() == null
                        || enrolledCourseIds.isEmpty()
                        || enrolledCourseIds.contains(assignment.getCourse().getId()))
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
                assignment.getStatus()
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

    public record CourseSummary(Long id, String name, String instructor, String category, String description) {}
    public record CourseWriteRequest(String name, String instructor, String category, String complexity, String description) {}
    public record MaterialUpdateRequest(String title, String description, String materialType, String externalUrl, Long courseId) {}
    public record AssignmentWriteRequest(String title, String description, LocalDateTime deadline, String priority, String status, Long courseId) {}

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
            LocalDateTime updatedAt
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
                    m.getUpdatedAt()
            );
        }
    }

    public record EnrollmentSummary(Long id, Long courseId, String courseName, LocalDateTime enrollmentDate, Integer progress, String status) {}
    public record CourseEnrollmentResponse(Long id, String name, String instructor, Integer progress, String status) {}
    public record AssignmentResponse(Long id, String title, String description, String course, String priority, LocalDateTime deadline, String status) {}
    public record AttendanceResponse(Long id, String subject, String status, LocalDate date) {}
}
