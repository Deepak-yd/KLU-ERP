package com.nexus.backend.controller;

import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.model.AccessPackage;
import com.nexus.backend.model.DisciplineIssue;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.model.UserExtendedProfile;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.repository.AccessPackageRepository;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.DisciplineIssueRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserExtendedProfileRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelGatePassRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = "*")
public class ProfileController {
    private final FacultyRepository facultyRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final HostelGatePassRepository gatePassRepository;
    private final AccessPackageRepository packageRepository;
    private final CourseRepository courseRepository;
    private final AccessPackageService accessPackageService;
    private final DepartmentScopeGuard departmentScopeGuard;
    private final UserPermissionOverrideRepository overrideRepository;
    private final UserExtendedProfileRepository extendedProfileRepository;
    private final DisciplineIssueRepository disciplineIssueRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public ProfileController(
            FacultyRepository facultyRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            HostelGatePassRepository gatePassRepository,
            AccessPackageRepository packageRepository,
            CourseRepository courseRepository,
            AccessPackageService accessPackageService,
            DepartmentScopeGuard departmentScopeGuard,
            UserPermissionOverrideRepository overrideRepository,
            UserExtendedProfileRepository extendedProfileRepository,
            DisciplineIssueRepository disciplineIssueRepository,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        this.facultyRepository = facultyRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.gatePassRepository = gatePassRepository;
        this.packageRepository = packageRepository;
        this.courseRepository = courseRepository;
        this.accessPackageService = accessPackageService;
        this.departmentScopeGuard = departmentScopeGuard;
        this.overrideRepository = overrideRepository;
        this.extendedProfileRepository = extendedProfileRepository;
        this.disciplineIssueRepository = disciplineIssueRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public ProfileResponse getMyProfile(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        AccessPackage pkg = user.getAccessPackage() != null
                ? user.getAccessPackage()
                : accessPackageService.getDefaultPackageForRole(user.getRole());
        boolean hasOverrides = user.getId() != null && overrideRepository.existsByUserId(user.getId());
        String dataScope = departmentScopeGuard.resolveDataScope(user).name();
        ProfileResponse.ExtendedProfileDto details = toExtendedDto(
                user.getId() == null ? null : extendedProfileRepository.findByUserId(user.getId()).orElse(null)
        );
        List<ProfileResponse.DisciplineIssueView> disciplineIssues = user.getId() == null
                ? List.of()
                : disciplineIssueRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                        .map(ProfileController::toDisciplineView)
                        .toList();

        if (user.getRole() == Role.STUDENT) {
            Student student = studentRepository.findByUser(user).orElse(null);
            List<String> blockers = new ArrayList<>();
            Boolean hallTicketEligible = null;
            if (student != null) {
                int attendance = student.getAttendancePercentage() == null ? 0 : student.getAttendancePercentage();
                double feeDue = student.getFeeDue() == null ? 0.0 : student.getFeeDue();
                if (attendance < 75) {
                    blockers.add("Attendance below 75% (" + attendance + "%)");
                }
                if (feeDue > 0) {
                    blockers.add("Pending fee dues: " + feeDue);
                }
                hallTicketEligible = blockers.isEmpty() && !user.isSuspended();
                if (user.isSuspended()) {
                    blockers.add("Account suspended — Hall Ticket and submissions locked.");
                }
            }
            List<ProfileResponse.GatePassSummary> passes = gatePassRepository
                    .findTop5ByStudentUsernameOrderByOutTimeDesc(user.getUsername())
                    .stream()
                    .map(this::toGatePassSummary)
                    .toList();

            return new ProfileResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getName(),
                    user.getEmail(),
                    user.getPhone(),
                    user.getRole().name(),
                    user.isActive(),
                    user.isMfaEnabled(),
                    user.isSuspended(),
                    user.getSuspensionReason(),
                    user.getSuspendedAt(),
                    user.getSuspendedUntil(),
                    user.getSuspendedBy(),
                    student == null ? user.getUsername() : student.getInstitutionalId(),
                    student != null && student.getBranch() != null ? student.getBranch() : user.getDepartment(),
                    student == null ? null : student.getAdmissionYear(),
                    user.getHostelBlock(),
                    user.getRoomNumber(),
                    pkg == null ? null : pkg.getId(),
                    pkg == null ? null : pkg.getCode(),
                    pkg == null ? null : pkg.getName(),
                    pkg == null ? null : pkg.getDescription(),
                    hasOverrides,
                    dataScope,
                    student == null ? null : student.getApplicationNumber(),
                    student == null ? null : student.getTokenNumber(),
                    student == null || student.getCourse() == null ? null : student.getCourse().getName(),
                    student == null ? null : student.getCgpa(),
                    student == null ? null : student.getFeeDue(),
                    student == null ? null : student.getAttendancePercentage(),
                    student == null ? null : student.getCompletionPercentage(),
                    student == null ? null : student.getActiveCoursesCount(),
                    hallTicketEligible,
                    blockers,
                    null, null, null, null,
                    null, null, null, null, null,
                    passes,
                    details,
                    disciplineIssues
            );
        }

        if (user.getRole() == Role.FACULTY) {
            var faculty = facultyRepository.findByUser(user).orElse(null);
            return new ProfileResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getName(),
                    user.getEmail(),
                    user.getPhone(),
                    user.getRole().name(),
                    user.isActive(),
                    user.isMfaEnabled(),
                    user.isSuspended(),
                    user.getSuspensionReason(),
                    user.getSuspendedAt(),
                    user.getSuspendedUntil(),
                    user.getSuspendedBy(),
                    faculty == null ? user.getUsername() : faculty.getInstitutionalId(),
                    faculty != null && faculty.getDepartment() != null ? faculty.getDepartment() : user.getDepartment(),
                    null,
                    user.getHostelBlock(),
                    user.getRoomNumber(),
                    pkg == null ? null : pkg.getId(),
                    pkg == null ? null : pkg.getCode(),
                    pkg == null ? null : pkg.getName(),
                    pkg == null ? null : pkg.getDescription(),
                    hasOverrides,
                    dataScope,
                    null, null, null, null, null, null, null, null, null, List.of(),
                    faculty == null ? null : faculty.getFeedbackScore(),
                    faculty == null ? null : faculty.getAuthoredModules(),
                    faculty == null ? null : faculty.getResearchCitations(),
                    faculty == null ? null : faculty.getIndustrySyncPct(),
                    null, null, null, null, null,
                    List.of(),
                    details,
                    disciplineIssues
            );
        }

        long managedResidents = countManagedResidents(user);
        long pendingPasses = gatePassRepository.countByStatus("REQUESTED");
        List<ProfileResponse.GatePassSummary> passes = gatePassRepository.findTop5ByOrderByOutTimeDesc()
                .stream()
                .map(this::toGatePassSummary)
                .toList();

        Long totalUsers = user.getRole() == Role.ADMIN ? userRepository.count() : null;
        Long totalPackages = user.getRole() == Role.ADMIN ? packageRepository.count() : null;
        Long totalCourses = user.getRole() == Role.ADMIN ? courseRepository.count() : null;

        return new ProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name(),
                user.isActive(),
                user.isMfaEnabled(),
                user.isSuspended(),
                user.getSuspensionReason(),
                user.getSuspendedAt(),
                user.getSuspendedUntil(),
                user.getSuspendedBy(),
                user.getUsername(),
                user.getDepartment(),
                null,
                user.getHostelBlock(),
                user.getRoomNumber(),
                pkg == null ? null : pkg.getId(),
                pkg == null ? null : pkg.getCode(),
                pkg == null ? null : pkg.getName(),
                pkg == null ? null : pkg.getDescription(),
                hasOverrides,
                dataScope,
                null, null, null, null, null, null, null, null, null, List.of(),
                null, null, null, null,
                managedResidents,
                pendingPasses,
                totalUsers,
                totalPackages,
                totalCourses,
                passes,
                details,
                disciplineIssues
        );
    }

    @PostMapping("/password")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public Map<String, String> changeMyPassword(
            @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (request == null || request.currentPassword() == null || request.currentPassword().isBlank()
                || request.newPassword() == null || request.newPassword().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password and new password are required.");
        }
        String newPassword = request.newPassword().trim();
        if (newPassword.length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 3 characters.");
        }

        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        if (user.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts are restricted to view-only mode.");
        }

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        auditService.record(
                user.getUsername(),
                user.getRole().name(),
                ErpModule.USER_CONFIG,
                "User",
                String.valueOf(user.getId()),
                "CHANGE_PASSWORD",
                "INFO",
                "User updated their own password",
                null,
                null
        );
        return Map.of("message", "Password updated successfully.");
    }

    public static ProfileResponse.ExtendedProfileDto toExtendedDto(UserExtendedProfile p) {
        if (p == null) {
            return ProfileResponse.ExtendedProfileDto.empty();
        }
        return new ProfileResponse.ExtendedProfileDto(
                p.getGender(),
                p.getDateOfBirth(),
                p.getBloodGroup(),
                p.getNationality(),
                p.getMotherTongue(),
                p.getCategory(),
                p.getCurrentAddress(),
                p.getPermanentAddress(),
                p.getCity(),
                p.getState(),
                p.getPostalCode(),
                p.getCountry(),
                p.getAlternatePhone(),
                p.getPersonalEmail(),
                p.getEmergencyContactName(),
                p.getEmergencyContactPhone(),
                p.getEmergencyContactRelation(),
                p.getNationalIdNumber(),
                p.getPanNumber(),
                p.getPassportNumber(),
                p.getAbcId(),
                p.getFatherName(),
                p.getFatherPhone(),
                p.getFatherOccupation(),
                p.getMotherName(),
                p.getMotherPhone(),
                p.getGuardianName(),
                p.getGuardianPhone(),
                p.getTenthSchool(),
                p.getTenthBoard(),
                p.getTenthYear(),
                p.getTenthScore(),
                p.getTwelfthCollege(),
                p.getTwelfthBoard(),
                p.getTwelfthYear(),
                p.getTwelfthScore(),
                p.getHighestDegree(),
                p.getSpecialization(),
                p.getPreviousInstitution()
        );
    }

    public static ProfileResponse.DisciplineIssueView toDisciplineView(DisciplineIssue issue) {
        User target = issue.getUser();
        return new ProfileResponse.DisciplineIssueView(
                issue.getId(),
                target == null ? null : target.getId(),
                target == null ? null : target.getUsername(),
                target == null ? null : target.getName(),
                target == null || target.getRole() == null ? null : target.getRole().name(),
                issue.getTitle(),
                issue.getCategory(),
                issue.getSeverity(),
                issue.getDescription(),
                issue.getActionTaken(),
                issue.isTriggersSuspension(),
                issue.getSuspendedUntil(),
                issue.getStatus(),
                issue.getIssuedBy(),
                issue.getCreatedAt(),
                issue.getResolvedAt()
        );
    }

    private long countManagedResidents(User actor) {
        String assignedBlock = actor.getHostelBlock();
        List<User> students = userRepository.findByRole(Role.STUDENT);
        if (assignedBlock == null || assignedBlock.isBlank()
                || assignedBlock.trim().equalsIgnoreCase("All Blocks")) {
            return students.size();
        }
        String normalized = assignedBlock.trim();
        long blockMatches = students.stream()
                .filter(s -> s.getHostelBlock() != null && s.getHostelBlock().trim().equalsIgnoreCase(normalized))
                .count();
        return blockMatches > 0 ? blockMatches : students.size();
    }

    private ProfileResponse.GatePassSummary toGatePassSummary(HostelGatePass pass) {
        return new ProfileResponse.GatePassSummary(
                pass.getId(),
                pass.getStudentUsername(),
                pass.getHostelBlock(),
                pass.getRoomNo(),
                pass.getReason(),
                pass.getOutTime(),
                pass.getExpectedReturn(),
                pass.getStatus(),
                pass.getWardenApprovedBy(),
                pass.getQrCode()
        );
    }

    public record ChangePasswordRequest(String currentPassword, String newPassword) {}
}
