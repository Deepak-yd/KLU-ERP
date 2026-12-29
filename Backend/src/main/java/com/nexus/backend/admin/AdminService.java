package com.nexus.backend.admin;

import com.nexus.backend.dto.AdminCourseResponse;
import com.nexus.backend.dto.AdminOverviewResponse;
import com.nexus.backend.dto.AdminUserRequest;
import com.nexus.backend.dto.AdminUserResponse;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.ModulePermission;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
public class AdminService {
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final SubjectRepository subjectRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarkRepository markRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final DutyTagAssignmentRepository dutyTagRepository;
    private final ApprovalDelegationRepository delegationRepository;
    private final UserPermissionOverrideRepository overrideRepository;
    private final AccessPackageRepository packageRepository;
    private final AccessPackageService accessPackageService;
    private final PermissionMatrixService permissionMatrixService;
    private final InstitutionalIdService institutionalIdService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Autowired(required = false)
    private UserExtendedProfileRepository extendedProfileRepository;

    @Autowired(required = false)
    private DisciplineIssueRepository disciplineIssueRepository;

    @Autowired(required = false)
    private StudentOnboardingTokenRepository onboardingTokenRepository;

    @Autowired(required = false)
    private TimeSlotRepository timeSlotRepository;

    public AdminService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            InstitutionalIdService institutionalIdService,
            PasswordEncoder passwordEncoder
    ) {
        this(userRepository, studentRepository, facultyRepository, courseRepository, null, enrollmentRepository,
                null, null, null, null, null, null, null, null, null,
                institutionalIdService, passwordEncoder, null);
    }

    @Autowired
    public AdminService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            CourseRepository courseRepository,
            SubjectRepository subjectRepository,
            EnrollmentRepository enrollmentRepository,
            AttendanceRepository attendanceRepository,
            MarkRepository markRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            DutyTagAssignmentRepository dutyTagRepository,
            ApprovalDelegationRepository delegationRepository,
            UserPermissionOverrideRepository overrideRepository,
            AccessPackageRepository packageRepository,
            AccessPackageService accessPackageService,
            PermissionMatrixService permissionMatrixService,
            InstitutionalIdService institutionalIdService,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.courseRepository = courseRepository;
        this.subjectRepository = subjectRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.markRepository = markRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.dutyTagRepository = dutyTagRepository;
        this.delegationRepository = delegationRepository;
        this.overrideRepository = overrideRepository;
        this.packageRepository = packageRepository;
        this.accessPackageService = accessPackageService;
        this.permissionMatrixService = permissionMatrixService;
        this.institutionalIdService = institutionalIdService;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(String query) {
        return getUsers(query, null);
    }

    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(String query, Role roleFilter) {
        Map<Long, Student> students = studentsByUserId();
        Map<Long, Faculty> faculties = facultiesByUserId();
        String normalized = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);

        return userRepository.findAll().stream()
                .filter(user -> roleFilter == null || user.getRole() == roleFilter)
                .filter(user -> normalized.isEmpty() || containsSearchTerm(user, students, faculties, normalized))
                .map(user -> toResponse(user, students.get(user.getId()), faculties.get(user.getId()), false))
                .sorted(Comparator.comparing(AdminUserResponse::username, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminUserResponse getUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        Student student = studentRepository.findByUser(user).orElse(null);
        Faculty faculty = facultyRepository.findByUser(user).orElse(null);
        return toResponse(user, student, faculty, true);
    }

    @Transactional
    public AdminUserResponse createUser(AdminUserRequest request) {
        validateAccount(request, true);
        Role role = request.getRole();
        String username = usernameForNewUser(request, role);
        ensureUsernameAvailable(username, null);
        ensureEmailAvailable(request.getEmail(), null);

        AccessPackage assignedPackage = accessPackageService != null
                ? accessPackageService.getPackageEntityOrDefault(request.getPackageId(), role)
                : null;

        User user = User.builder()
                .username(username)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .name(request.getName().trim())
                .email(normalizeEmail(request.getEmail()))
                .department(normalizeDepartment(request.getDepartment(), role))
                .phone(trimToNull(request.getPhone()))
                .hostelBlock(trimToNull(request.getHostelBlock()))
                .roomNumber(trimToNull(request.getRoomNumber()))
                .accessPackage(assignedPackage)
                .active(request.getActive() == null || request.getActive())
                .build();
        userRepository.save(user);
        updateRoleProfile(user, request);
        syncPermissionOverrides(user, request);

        if (auditService != null) {
            auditService.record("ADMIN", "ADMIN", ErpModule.USER_CONFIG, "User", String.valueOf(user.getId()),
                    "CREATE_USER", "INFO", "Created " + role + " user " + username, null,
                    assignedPackage == null ? role.name() : assignedPackage.getCode());
        }
        return getUser(user.getId());
    }

    @Transactional
    public AdminUserResponse updateUser(Long id, AdminUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User details are required.");
        }
        if (request.getRole() == null) {
            request.setRole(user.getRole());
        }
        validateAccount(request, false);

        Role previousRole = user.getRole();
        Role updatedRole = request.getRole();
        if (previousRole == Role.ADMIN && updatedRole != Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The last administrator cannot be demoted.");
        }
        String updatedEmail = normalizeEmail(request.getEmail());
        ensureEmailAvailable(updatedEmail, user.getId());

        user.setRole(updatedRole);
        user.setName(request.getName().trim());
        user.setEmail(updatedEmail);
        user.setPhone(trimToNull(request.getPhone()));
        user.setHostelBlock(trimToNull(request.getHostelBlock()));
        user.setRoomNumber(trimToNull(request.getRoomNumber()));
        if (request.getActive() != null) {
            if (!request.getActive() && user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "The last administrator cannot be deactivated.");
            }
            user.setActive(request.getActive());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        if (request.getUsername() != null && !request.getUsername().isBlank()
                && !request.getUsername().trim().equals(user.getUsername())) {
            String updatedUsername = request.getUsername().trim();
            ensureUsernameAvailable(updatedUsername, user.getId());
            user.setUsername(updatedUsername);
        } else if (updatedRole == Role.STUDENT && previousRole != Role.STUDENT) {
            validateStudentFields(request);
            if (isBlank(request.getUsername())) {
                user.setUsername(institutionalIdService.nextStudentId(request.getAdmissionYear(), request.getDepartment()));
            }
        } else if (updatedRole == Role.FACULTY && previousRole != Role.FACULTY) {
            validateDepartment(request.getDepartment());
            if (isBlank(request.getUsername())) {
                user.setUsername(institutionalIdService.nextFacultyId(request.getDepartment()));
            }
        }

        user.setDepartment(normalizeDepartment(request.getDepartment(), updatedRole));

        if (accessPackageService != null) {
            if (request.getPackageId() != null) {
                user.setAccessPackage(accessPackageService.getPackageEntityOrDefault(request.getPackageId(), updatedRole));
            } else if (user.getAccessPackage() == null || previousRole != updatedRole) {
                user.setAccessPackage(accessPackageService.getDefaultPackageForRole(updatedRole));
            }
        }

        userRepository.save(user);
        updateRoleProfile(user, request);
        if (request.getCustomizePermissions() != null) {
            syncPermissionOverrides(user, request);
        }

        if (auditService != null) {
            auditService.record("ADMIN", "ADMIN", ErpModule.USER_CONFIG, "User", String.valueOf(user.getId()),
                    "UPDATE_USER", "INFO", "Updated user " + user.getUsername(), previousRole.name(), updatedRole.name());
        }
        return getUser(user.getId());
    }

    @Transactional
    public void deleteUser(Long id, String actorUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (actorUsername != null && actorUsername.equalsIgnoreCase(user.getUsername())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot delete the currently signed-in administrator account.");
        }
        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The last administrator account cannot be deleted.");
        }

        // Remove linked student records safely
        studentRepository.findByUser(user).ifPresent(student -> {
            if (attendanceRepository != null) attendanceRepository.deleteByStudentId(student.getId());
            if (markRepository != null) markRepository.deleteByStudentId(student.getId());
            if (timeSlotRepository != null) timeSlotRepository.deleteByStudentId(student.getId());
            enrollmentRepository.deleteByStudentId(student.getId());
            studentRepository.delete(student);
        });

        // Remove linked faculty record safely
        facultyRepository.findByUser(user).ifPresent(facultyRepository::delete);

        // Remove linked governance / override / token rows
        if (overrideRepository != null) overrideRepository.deleteByUserId(user.getId());
        if (extendedProfileRepository != null) extendedProfileRepository.deleteByUserId(user.getId());
        if (disciplineIssueRepository != null) disciplineIssueRepository.deleteByUserId(user.getId());
        if (onboardingTokenRepository != null) onboardingTokenRepository.deleteByUserId(user.getId());
        if (passwordResetTokenRepository != null) passwordResetTokenRepository.deleteByUser(user);
        if (dutyTagRepository != null) dutyTagRepository.deleteByUserId(user.getId());
        if (delegationRepository != null) delegationRepository.deleteByDelegateIdOrDelegatorId(user.getId(), user.getId());

        String deletedUsername = user.getUsername();
        Role deletedRole = user.getRole();
        userRepository.delete(user);

        if (auditService != null) {
            auditService.record(actorUsername == null ? "ADMIN" : actorUsername, "ADMIN", ErpModule.USER_CONFIG,
                    "User", String.valueOf(id), "DELETE_USER", "WARNING",
                    "Deleted user " + deletedUsername + " (" + deletedRole + ")", deletedUsername, "DELETED");
        }
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse getOverview() {
        List<User> users = userRepository.findAll();
        List<Student> students = studentRepository.findAll();
        Map<String, Long> groupedStudents = new HashMap<>();
        for (Student student : students) {
            String key = student.getAdmissionYear() + "|" + student.getBranch();
            groupedStudents.merge(key, 1L, Long::sum);
        }

        List<AdminOverviewResponse.YearDepartmentCount> groups = new ArrayList<>();
        groupedStudents.forEach((key, count) -> {
            String[] parts = key.split("\\|", 2);
            groups.add(new AdminOverviewResponse.YearDepartmentCount(
                    Integer.parseInt(parts[0]), parts[1], count));
        });
        groups.sort(Comparator.comparingInt(AdminOverviewResponse.YearDepartmentCount::admissionYear)
                .thenComparing(AdminOverviewResponse.YearDepartmentCount::department));

        long packageCount = packageRepository == null ? 0L : packageRepository.count();

        return new AdminOverviewResponse(
                users.size(),
                users.stream().filter(user -> user.getRole() == Role.STUDENT).count(),
                users.stream().filter(user -> user.getRole() == Role.FACULTY).count(),
                users.stream().filter(user -> user.getRole() == Role.WARDEN).count(),
                users.stream().filter(user -> user.getRole() == Role.ADMISSION).count(),
                users.stream().filter(user -> user.getRole() == Role.ADMIN).count(),
                courseRepository.count(),
                enrollmentRepository.count(),
                packageCount,
                groups
        );
    }

    @Transactional(readOnly = true)
    public List<AdminCourseResponse> getCourses() {
        Map<Long, Long> enrollments = new HashMap<>();
        for (Enrollment enrollment : enrollmentRepository.findAll()) {
            if (enrollment.getCourse() != null) {
                enrollments.merge(enrollment.getCourse().getId(), 1L, Long::sum);
            }
        }
        return courseRepository.findAll().stream()
                .map(course -> toCourseResponse(course, enrollments.getOrDefault(course.getId(), 0L)))
                .sorted(Comparator.comparing(AdminCourseResponse::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional
    public AdminCourseResponse createCourse(CourseRequest request) {
        if (request == null || isBlank(request.name())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course name is required.");
        }
        Course saved = courseRepository.save(Course.builder()
                .name(request.name().trim())
                .instructor(trimToNull(request.instructor()))
                .category(trimToNull(request.category()))
                .complexity(trimToNull(request.complexity()))
                .description(trimToNull(request.description()))
                .rating(request.rating() == null ? 0.0f : request.rating())
                .studentsCount(0)
                .build());
        if (subjectRepository != null) {
            subjectRepository.save(Subject.builder()
                    .name(saved.getName())
                    .code("CRS-" + saved.getId())
                    .course(saved)
                    .credit(3)
                    .status("Optimal")
                    .build());
        }
        return toCourseResponse(saved, 0L);
    }

    @Transactional
    public AdminCourseResponse updateCourse(Long id, CourseRequest request) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
        if (request == null || isBlank(request.name())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course name is required.");
        }
        course.setName(request.name().trim());
        course.setInstructor(trimToNull(request.instructor()));
        course.setCategory(trimToNull(request.category()));
        course.setComplexity(trimToNull(request.complexity()));
        course.setDescription(trimToNull(request.description()));
        if (request.rating() != null) {
            course.setRating(request.rating());
        }
        Course saved = courseRepository.save(course);
        if (subjectRepository != null) {
            List<Subject> linked = subjectRepository.findByCourseId(saved.getId());
            if (linked.isEmpty()) {
                subjectRepository.save(Subject.builder()
                        .name(saved.getName())
                        .code("CRS-" + saved.getId())
                        .course(saved)
                        .credit(3)
                        .status("Optimal")
                        .build());
            } else {
                for (Subject s : linked) {
                    if (s.getCode() != null && s.getCode().equals("CRS-" + saved.getId())) {
                        s.setName(saved.getName());
                        subjectRepository.save(s);
                    }
                }
            }
        }
        long count = enrollmentRepository.findByCourseId(id).size();
        return toCourseResponse(saved, count);
    }

    @Transactional
    public void deleteCourse(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found."));
        if (subjectRepository != null) {
            for (Subject s : subjectRepository.findByCourseId(id)) {
                if (markRepository != null) {
                    for (Mark m : markRepository.findBySubjectId(s.getId())) {
                        m.setSubject(null);
                        markRepository.save(m);
                    }
                }
                if (attendanceRepository != null) {
                    for (Attendance a : attendanceRepository.findBySubjectId(s.getId())) {
                        a.setSubject(null);
                        attendanceRepository.save(a);
                    }
                }
            }
            subjectRepository.deleteByCourseId(id);
        }
        enrollmentRepository.deleteByCourseId(id);
        courseRepository.delete(course);
    }

    private void syncPermissionOverrides(User user, AdminUserRequest request) {
        if (overrideRepository == null) {
            return;
        }
        overrideRepository.deleteByUserId(user.getId());
        if (!Boolean.TRUE.equals(request.getCustomizePermissions()) || request.getPermissionOverrides() == null) {
            return;
        }
        Set<ErpModule> seen = EnumSet.noneOf(ErpModule.class);
        List<UserPermissionOverride> toSave = new ArrayList<>();
        for (AccessPackageService.PermissionEntryDto dto : request.getPermissionOverrides()) {
            if (dto == null || dto.module() == null || !seen.add(dto.module())) {
                continue;
            }
            // Store even all-false overrides so Admin can explicitly revoke a module from this user
            toSave.add(UserPermissionOverride.builder()
                    .user(user)
                    .module(dto.module())
                    .dataScope(dto.dataScope() == null ? DataScope.SELF : dto.dataScope())
                    .canView(dto.canView())
                    .canCreate(dto.canCreate())
                    .canEdit(dto.canEdit())
                    .canUpload(dto.canUpload())
                    .canDelete(dto.canDelete())
                    .canApprove(dto.canApprove())
                    .canExport(dto.canExport())
                    .build());
        }
        if (!toSave.isEmpty()) {
            overrideRepository.saveAll(toSave);
        }
    }

    private void updateRoleProfile(User user, AdminUserRequest request) {
        if (user.getRole() == Role.STUDENT) {
            validateStudentFields(request);
            Student student = studentRepository.findByUser(user).orElseGet(() -> Student.builder().user(user).build());
            student.setName(user.getName());
            student.setBranch(request.getDepartment());
            student.setAdmissionYear(request.getAdmissionYear());
            student.setInstitutionalId(user.getUsername());
            student.setCourse(request.getCourseId() == null ? null : courseRepository.findById(request.getCourseId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected course does not exist.")));
            student.setCgpa(request.getCgpa());
            student.setFeeDue(request.getFeeDue());
            student.setAttendancePercentage(request.getAttendancePercentage());
            student.setCompletionPercentage(request.getCompletionPercentage());
            student.setActiveCoursesCount(request.getActiveCoursesCount());
            studentRepository.save(student);
        } else if (user.getRole() == Role.FACULTY) {
            validateDepartment(request.getDepartment());
            Faculty faculty = facultyRepository.findByUser(user).orElseGet(() -> Faculty.builder().user(user).build());
            faculty.setName(user.getName());
            faculty.setDepartment(request.getDepartment());
            faculty.setInstitutionalId(user.getUsername());
            faculty.setFeedbackScore(request.getFeedbackScore());
            faculty.setAuthoredModules(request.getAuthoredModules());
            faculty.setResearchCitations(request.getResearchCitations());
            faculty.setIndustrySyncPct(request.getIndustrySyncPct());
            facultyRepository.save(faculty);
        }
    }

    private void validateAccount(AdminUserRequest request, boolean creating) {
        if (request == null || request.getRole() == null || isBlank(request.getName())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name and role are required.");
        }
        if (creating && isBlank(request.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A password is required for a new user.");
        }
        if (creating && request.getRole() == Role.ADMIN && isBlank(request.getUsername())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username is required for an administrator account.");
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()
                && !request.getEmail().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address.");
        }
        if (request.getRole() == Role.STUDENT) {
            validateStudentFields(request);
        } else if (request.getRole() == Role.FACULTY) {
            validateDepartment(request.getDepartment());
        }
        if (request.getCgpa() != null && (request.getCgpa() < 0 || request.getCgpa() > 10)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CGPA must be between 0 and 10.");
        }
        if (request.getAttendancePercentage() != null
                && (request.getAttendancePercentage() < 0 || request.getAttendancePercentage() > 100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attendance must be between 0 and 100.");
        }
        if (request.getCompletionPercentage() != null
                && (request.getCompletionPercentage() < 0 || request.getCompletionPercentage() > 100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completion must be between 0 and 100.");
        }
    }

    private void validateStudentFields(AdminUserRequest request) {
        validateDepartment(request.getDepartment());
        if (request.getAdmissionYear() == null || request.getAdmissionYear() < 2000
                || request.getAdmissionYear() > 2099) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admission year must be between 2000 and 2099.");
        }
    }

    private void validateDepartment(String department) {
        if (isBlank(department) || !institutionalIdService.isSupportedDepartment(department)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose one of the supported departments.");
        }
    }

    private String usernameForNewUser(AdminUserRequest request, Role role) {
        if (!isBlank(request.getUsername())) {
            return request.getUsername().trim();
        }
        if (role == Role.STUDENT) {
            return institutionalIdService.nextStudentId(request.getAdmissionYear(), request.getDepartment());
        }
        if (role == Role.FACULTY) {
            return institutionalIdService.nextFacultyId(request.getDepartment());
        }
        if (role == Role.WARDEN) {
            long seq = userRepository.countByRole(Role.WARDEN) + 1;
            String candidate = String.format("WRD%04d", seq);
            while (userRepository.findByUsername(candidate).isPresent()) {
                seq++;
                candidate = String.format("WRD%04d", seq);
            }
            return candidate;
        }
        if (role == Role.ADMISSION) {
            long seq = userRepository.countByRole(Role.ADMISSION) + 1;
            String candidate = String.format("ADM%04d", seq);
            while (userRepository.findByUsername(candidate).isPresent()) {
                seq++;
                candidate = String.format("ADM%04d", seq);
            }
            return candidate;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username is required for this role.");
    }

    private String normalizeDepartment(String department, Role role) {
        if (!isBlank(department)) {
            return department.trim();
        }
        return switch (role) {
            case ADMIN -> "ADMIN";
            case WARDEN -> "HOSTEL";
            case ADMISSION -> "ADMISSIONS";
            default -> null;
        };
    }

    private void ensureEmailAvailable(String email, Long currentUserId) {
        if (email == null || email.isBlank()) return;
        userRepository.findByEmailIgnoreCase(email).ifPresent(existing -> {
            if (!existing.getId().equals(currentUserId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "That email address is already in use.");
            }
        });
    }

    private void ensureUsernameAvailable(String username, Long currentUserId) {
        userRepository.findByUsername(username).ifPresent(existing -> {
            if (!existing.getId().equals(currentUserId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "That username or generated ID is already in use.");
            }
        });
    }

    private String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private boolean containsSearchTerm(
            User user,
            Map<Long, Student> students,
            Map<Long, Faculty> faculties,
            String query
    ) {
        Student student = students.get(user.getId());
        Faculty faculty = faculties.get(user.getId());
        return contains(user.getUsername(), query)
                || contains(user.getName(), query)
                || contains(user.getEmail(), query)
                || contains(user.getDepartment(), query)
                || contains(user.getHostelBlock(), query)
                || (user.getAccessPackage() != null && contains(user.getAccessPackage().getName(), query))
                || (student != null && (contains(student.getInstitutionalId(), query)
                || contains(student.getApplicationNumber(), query)
                || contains(student.getTokenNumber(), query)
                || contains(student.getBranch(), query)
                || String.valueOf(student.getAdmissionYear()).contains(query)))
                || (faculty != null && (contains(faculty.getInstitutionalId(), query)
                || contains(faculty.getDepartment(), query)));
    }

    private boolean contains(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }

    private Map<Long, Student> studentsByUserId() {
        Map<Long, Student> result = new HashMap<>();
        studentRepository.findAll().forEach(student -> {
            if (student.getUser() != null) result.put(student.getUser().getId(), student);
        });
        return result;
    }

    private Map<Long, Faculty> facultiesByUserId() {
        Map<Long, Faculty> result = new HashMap<>();
        facultyRepository.findAll().forEach(faculty -> {
            if (faculty.getUser() != null) result.put(faculty.getUser().getId(), faculty);
        });
        return result;
    }

    private List<AccessPackageService.PermissionEntryDto> serializeEffectivePermissions(User user) {
        if (permissionMatrixService == null) {
            return List.of();
        }
        Map<ErpModule, ModulePermission> map = permissionMatrixService.getEffectivePermissions(user);
        return map.entrySet().stream()
                .sorted(Comparator.comparing(e -> e.getKey().name()))
                .map(e -> {
                    Set<PermissionAction> a = e.getValue().actions();
                    return new AccessPackageService.PermissionEntryDto(
                            e.getKey(),
                            e.getValue().scope(),
                            a.contains(PermissionAction.VIEW),
                            a.contains(PermissionAction.CREATE),
                            a.contains(PermissionAction.EDIT),
                            a.contains(PermissionAction.UPLOAD),
                            a.contains(PermissionAction.DELETE),
                            a.contains(PermissionAction.APPROVE),
                            a.contains(PermissionAction.EXPORT)
                    );
                })
                .toList();
    }

    private AdminUserResponse toResponse(User user, Student student, Faculty faculty, boolean includePermissions) {
        AccessPackage pkg = user.getAccessPackage();
        boolean hasOverrides = overrideRepository != null && user.getId() != null && overrideRepository.existsByUserId(user.getId());
        List<AccessPackageService.PermissionEntryDto> effectivePerms = includePermissions
                ? serializeEffectivePermissions(user)
                : List.of();

        if (user.getRole() == Role.STUDENT && student != null) {
            return new AdminUserResponse(
                    user.getId(), user.getUsername(), user.getName(), user.getEmail(),
                    user.getRole(), user.isActive(), user.isSuspended(), user.getSuspensionReason(), user.getSuspendedUntil(),
                    user.getPhone(), user.getHostelBlock(), user.getRoomNumber(),
                    pkg == null ? null : pkg.getId(), pkg == null ? null : pkg.getCode(), pkg == null ? null : pkg.getName(),
                    hasOverrides, effectivePerms,
                    student.getInstitutionalId(), student.getBranch(), student.getAdmissionYear(),
                    student.getApplicationNumber(), student.getTokenNumber(),
                    student.getCourse() == null ? null : student.getCourse().getId(),
                    student.getCourse() == null ? null : student.getCourse().getName(),
                    student.getCgpa(), student.getFeeDue(), student.getAttendancePercentage(),
                    student.getCompletionPercentage(), student.getActiveCoursesCount(),
                    null, null, null, null
            );
        }
        if (user.getRole() == Role.FACULTY && faculty != null) {
            return new AdminUserResponse(
                    user.getId(), user.getUsername(), user.getName(), user.getEmail(),
                    user.getRole(), user.isActive(), user.isSuspended(), user.getSuspensionReason(), user.getSuspendedUntil(),
                    user.getPhone(), user.getHostelBlock(), user.getRoomNumber(),
                    pkg == null ? null : pkg.getId(), pkg == null ? null : pkg.getCode(), pkg == null ? null : pkg.getName(),
                    hasOverrides, effectivePerms,
                    faculty.getInstitutionalId(), faculty.getDepartment(), null, null, null, null, null,
                    null, null, null, null, null,
                    faculty.getFeedbackScore(), faculty.getAuthoredModules(),
                    faculty.getResearchCitations(), faculty.getIndustrySyncPct()
            );
        }
        return new AdminUserResponse(
                user.getId(), user.getUsername(), user.getName(), user.getEmail(),
                user.getRole(), user.isActive(), user.isSuspended(), user.getSuspensionReason(), user.getSuspendedUntil(),
                user.getPhone(), user.getHostelBlock(), user.getRoomNumber(),
                pkg == null ? null : pkg.getId(), pkg == null ? null : pkg.getCode(), pkg == null ? null : pkg.getName(),
                hasOverrides, effectivePerms,
                user.getUsername(), user.getDepartment(), null, null, null, null, null,
                null, null, null, null, null,
                null, null, null, null
        );
    }

    private AdminCourseResponse toCourseResponse(Course course, long enrollmentCount) {
        return new AdminCourseResponse(course.getId(), course.getName(), course.getInstructor(),
                course.getCategory(), course.getComplexity(), course.getRating(), enrollmentCount);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public record CourseRequest(String name, String instructor, String category, String complexity, String description, Float rating) {}
}
