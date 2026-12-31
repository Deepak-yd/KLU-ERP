package com.nexus.backend.controller;

import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.academic.CourseSection;
import com.nexus.backend.academic.CourseSectionRepository;
import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.finance.PaymentTransaction;
import com.nexus.backend.finance.PaymentTransactionRepository;
import com.nexus.backend.klerp.KlerpModuleEntry;
import com.nexus.backend.klerp.KlerpModuleEntryRepository;
import com.nexus.backend.klerp.KlerpPortalCatalog;
import com.nexus.backend.model.AccessPackage;
import com.nexus.backend.model.Assignment;
import com.nexus.backend.model.Attendance;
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
import com.nexus.backend.repository.AssignmentRepository;
import com.nexus.backend.repository.AttendanceRepository;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.DisciplineIssueRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserExtendedProfileRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelScope;
import com.nexus.backend.services.HostelGatePassRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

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

    @Autowired(required = false)
    private CourseRegistrationRepository registrationRepository;
    @Autowired(required = false)
    private CourseSectionRepository sectionRepository;
    @Autowired(required = false)
    private AttendanceRepository attendanceRepository;
    @Autowired(required = false)
    private PaymentTransactionRepository paymentTransactionRepository;
    @Autowired(required = false)
    private AssignmentRepository assignmentRepository;
    @Autowired(required = false)
    private KlerpModuleEntryRepository klerpModuleEntryRepository;

    @Autowired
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
        List<HostelGatePass> scopedPasses = user.getRole()==Role.WARDEN ? scopedWardenPasses(user) : gatePassRepository.findTop5ByOrderByOutTimeDesc();
        long pendingPasses = user.getRole()==Role.WARDEN ? scopedPasses.stream().filter(p->"REQUESTED".equals(p.getStatus())).count() : gatePassRepository.countByStatus("REQUESTED");
        List<ProfileResponse.GatePassSummary> passes = scopedPasses
                .stream().limit(5)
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

    /**
     * KL ERP viewprofileindi structured bio card and 13 cst-tabs payload.
     */
    @GetMapping({"/me/klerp-tabs", "/{userId}/klerp-tabs"})
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public KlerpProfileTabsResponse getKlerpProfileTabs(
            @PathVariable(required = false) Long userId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        User target = actor;
        if (userId != null && !userId.equals(actor.getId())) {
            if (actor.getRole() == Role.STUDENT) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Students may only inspect their own KL ERP profile tabs.");
            }
            target = userRepository.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target user not found."));
        }
        return buildKlerpProfileTabs(target);
    }

    @PutMapping({"/me/klerp-bio", "/{userId}/klerp-bio"})
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public KlerpProfileTabsResponse updateKlerpBio(
            @PathVariable(required = false) Long userId,
            @RequestBody KlerpBioUpdateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (actor.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts are restricted to view-only mode.");
        }
        User target = actor;
        if (userId != null && !userId.equals(actor.getId())) {
            if (actor.getRole() != Role.ADMIN && actor.getRole() != Role.FACULTY && actor.getRole() != Role.ADMISSION) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only Admin, Faculty, or Admission staff can edit another profile.");
            }
            target = userRepository.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target user not found."));
        }

        final User resolvedTarget = target;
        UserExtendedProfile ext = extendedProfileRepository.findByUserId(resolvedTarget.getId())
                .orElseGet(() -> UserExtendedProfile.builder().user(resolvedTarget).build());

        if (request != null) {
            if (request.firstName() != null) ext.setFirstName(request.firstName().trim());
            if (request.middleName() != null) ext.setMiddleName(request.middleName().trim());
            if (request.lastName() != null) ext.setLastName(request.lastName().trim());
            if (request.admissionDate() != null) ext.setAdmissionDate(request.admissionDate().trim());
            if (request.heightCm() != null) ext.setHeightCm(request.heightCm().trim());
            if (request.weightKg() != null) ext.setWeightKg(request.weightKg().trim());
            if (request.regulation() != null) ext.setRegulation(request.regulation().trim());
            if (request.program() != null) ext.setProgram(request.program().trim());
            if (request.motherMaidenName() != null) ext.setMotherMaidenName(request.motherMaidenName().trim());
            if (request.maritalStatus() != null) ext.setMaritalStatus(request.maritalStatus().trim());
            if (request.identificationMark() != null) ext.setIdentificationMark(request.identificationMark().trim());
            if (request.disability() != null) ext.setDisability(request.disability().trim());
            if (request.placeOfBirth() != null) ext.setPlaceOfBirth(request.placeOfBirth().trim());
            if (request.tcStatus() != null) ext.setTcStatus(request.tcStatus().trim());
            if (request.religion() != null) ext.setReligion(request.religion().trim());
            if (request.majorDegree() != null) ext.setMajorDegree(request.majorDegree().trim());
            if (request.referredBy() != null) ext.setReferredBy(request.referredBy().trim());
            if (request.campus() != null) ext.setCampus(request.campus().trim());
            if (request.admissionType() != null) ext.setAdmissionType(request.admissionType().trim());
            if (request.hostelStatus() != null) ext.setHostelStatus(request.hostelStatus().trim());
            if (request.currentDepartment() != null) ext.setCurrentDepartment(request.currentDepartment().trim());
            if (request.advisorName() != null) ext.setAdvisorName(request.advisorName().trim());
            if (request.advisorEmail() != null) ext.setAdvisorEmail(request.advisorEmail().trim());
        }
        ext.setUpdatedAt(LocalDateTime.now());
        extendedProfileRepository.save(ext);

        auditService.record(
                actor.getUsername(),
                actor.getRole().name(),
                ErpModule.STUDENT_RECORDS,
                "UserExtendedProfile",
                String.valueOf(target.getId()),
                "UPDATE_KLERP_PROFILE_BIO",
                "INFO",
                "Updated KL ERP profile metadata for " + target.getUsername(),
                null,
                null
        );
        return buildKlerpProfileTabs(target);
    }

    private KlerpProfileTabsResponse buildKlerpProfileTabs(User target) {
        Student student = target.getRole() == Role.STUDENT ? studentRepository.findByUser(target).orElse(null) : null;
        UserExtendedProfile p = extendedProfileRepository.findByUserId(target.getId()).orElse(null);

        String fullName = target.getName() != null ? target.getName().trim() : target.getUsername();
        String[] nameParts = fullName.isBlank() ? new String[0] : fullName.split("\\s+");
        String firstName = (p != null && p.getFirstName() != null) ? p.getFirstName() : (nameParts.length > 0 ? nameParts[0] : fullName);
        String lastName = (p != null && p.getLastName() != null) ? p.getLastName() : (nameParts.length > 1 ? nameParts[nameParts.length - 1] : "");
        String middleName = (p != null && p.getMiddleName() != null) ? p.getMiddleName() : "";

        String universityId = student != null && student.getInstitutionalId() != null ? student.getInstitutionalId() : target.getUsername();
        String admissionDate = (p != null && p.getAdmissionDate() != null)
                ? p.getAdmissionDate()
                : (student != null && student.getAdmissionYear() != null ? "01-08-" + student.getAdmissionYear() : "");
        String regulation = (p != null && p.getRegulation() != null) ? p.getRegulation() : "R24";
        String program = (p != null && p.getProgram() != null) ? p.getProgram() : "UG";
        String campus = (p != null && p.getCampus() != null) ? p.getCampus() : "KLVZA";
        String hostelStatus = (p != null && p.getHostelStatus() != null)
                ? p.getHostelStatus()
                : (target.getHostelBlock() != null && !target.getHostelBlock().isBlank() ? "Hostler" : "Day Scholar");
        String dept = (p != null && p.getCurrentDepartment() != null)
                ? p.getCurrentDepartment()
                : (student != null && student.getBranch() != null ? student.getBranch() : target.getDepartment());

        KlerpBioCard bioCard = new KlerpBioCard(
                universityId,
                fullName,
                admissionDate,
                p == null ? null : p.getDateOfBirth(),
                p == null ? null : p.getBloodGroup(),
                target.getEmail(),
                p == null ? null : p.getHeightCm(),
                p == null ? null : p.getWeightKg(),
                regulation,
                program
        );

        KlerpPersonalInfo personalInfo = new KlerpPersonalInfo(
                firstName,
                middleName,
                lastName,
                p == null ? null : p.getGender(),
                p == null ? null : p.getFatherName(),
                p == null ? null : p.getMotherName(),
                p == null ? null : p.getMotherMaidenName(),
                p != null && p.getMaritalStatus() != null ? p.getMaritalStatus() : "Single",
                p == null ? null : p.getMotherTongue(),
                p == null ? null : p.getCategory(),
                p == null ? null : p.getIdentificationMark(),
                p != null && p.getDisability() != null ? p.getDisability() : "NA",
                p == null ? null : p.getPlaceOfBirth(),
                p != null && p.getTcStatus() != null ? p.getTcStatus() : "Not Issued",
                p == null ? null : p.getReligion(),
                p == null ? null : p.getNationality(),
                p != null && p.getMajorDegree() != null
                        ? p.getMajorDegree()
                        : (student != null && student.getCourse() != null ? student.getCourse().getName() : "B.Tech"),
                p == null ? null : p.getReferredBy(),
                campus,
                p != null && p.getAdmissionType() != null ? p.getAdmissionType() : "Regular",
                hostelStatus,
                dept
        );

        List<ProfileResponse.DisciplineIssueView> discipline = disciplineIssueRepository.findByUserIdOrderByCreatedAtDesc(target.getId()).stream()
                .map(ProfileController::toDisciplineView)
                .toList();

        List<CourseRegistration> courses = registrationRepository == null
                ? List.of()
                : registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(target.getUsername());

        List<KlerpModuleEntry> activities = klerpModuleEntryRepository == null
                ? List.of()
                : klerpModuleEntryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc("CLUBS", target.getUsername());

        String advisorName = (p != null && p.getAdvisorName() != null)
                ? p.getAdvisorName()
                : (!courses.isEmpty() && courses.get(0).getInstructor() != null ? courses.get(0).getInstructor() : "Assigned Faculty Mentor");
        String advisorEmail = (p != null && p.getAdvisorEmail() != null) ? p.getAdvisorEmail() : "mentor@klu.edu.in";

        Map<String, Object> tabsData = new java.util.LinkedHashMap<>();
        tabsData.put("PERSONAL_INFORMATION", personalInfo);
        tabsData.put("ADDRESS_DETAILS", Map.of(
                "currentAddress", safeStr(p == null ? null : p.getCurrentAddress()),
                "permanentAddress", safeStr(p == null ? null : p.getPermanentAddress()),
                "city", safeStr(p == null ? null : p.getCity()),
                "state", safeStr(p == null ? null : p.getState()),
                "postalCode", safeStr(p == null ? null : p.getPostalCode()),
                "country", safeStr(p == null ? null : p.getCountry())
        ));
        tabsData.put("CONTACT_INFORMATION", Map.of(
                "primaryPhone", safeStr(target.getPhone()),
                "alternatePhone", safeStr(p == null ? null : p.getAlternatePhone()),
                "universityEmail", safeStr(target.getEmail()),
                "personalEmail", safeStr(p == null ? null : p.getPersonalEmail()),
                "emergencyContactName", safeStr(p == null ? null : p.getEmergencyContactName()),
                "emergencyContactPhone", safeStr(p == null ? null : p.getEmergencyContactPhone()),
                "emergencyContactRelation", safeStr(p == null ? null : p.getEmergencyContactRelation())
        ));
        tabsData.put("IDENTITY_INFORMATION", Map.of(
                "nationalIdNumber", safeStr(p == null ? null : p.getNationalIdNumber()),
                "panNumber", safeStr(p == null ? null : p.getPanNumber()),
                "passportNumber", safeStr(p == null ? null : p.getPassportNumber()),
                "abcId", safeStr(p == null ? null : p.getAbcId())
        ));
        tabsData.put("DEPENDENTS_DETAILS", Map.of(
                "fatherName", safeStr(p == null ? null : p.getFatherName()),
                "fatherPhone", safeStr(p == null ? null : p.getFatherPhone()),
                "fatherOccupation", safeStr(p == null ? null : p.getFatherOccupation()),
                "motherName", safeStr(p == null ? null : p.getMotherName()),
                "motherPhone", safeStr(p == null ? null : p.getMotherPhone()),
                "guardianName", safeStr(p == null ? null : p.getGuardianName()),
                "guardianPhone", safeStr(p == null ? null : p.getGuardianPhone())
        ));
        tabsData.put("QUALIFICATION_DETAILS", Map.ofEntries(
                Map.entry("tenthSchool", safeStr(p == null ? null : p.getTenthSchool())),
                Map.entry("tenthBoard", safeStr(p == null ? null : p.getTenthBoard())),
                Map.entry("tenthYear", safeStr(p == null ? null : p.getTenthYear())),
                Map.entry("tenthScore", safeStr(p == null ? null : p.getTenthScore())),
                Map.entry("twelfthCollege", safeStr(p == null ? null : p.getTwelfthCollege())),
                Map.entry("twelfthBoard", safeStr(p == null ? null : p.getTwelfthBoard())),
                Map.entry("twelfthYear", safeStr(p == null ? null : p.getTwelfthYear())),
                Map.entry("twelfthScore", safeStr(p == null ? null : p.getTwelfthScore())),
                Map.entry("highestDegree", safeStr(p == null ? null : p.getHighestDegree())),
                Map.entry("specialization", safeStr(p == null ? null : p.getSpecialization())),
                Map.entry("previousInstitution", safeStr(p == null ? null : p.getPreviousInstitution()))
        ));
        tabsData.put("PUBLICATIONS", activities.stream()
                .filter(a -> a.getMetaValue() != null && a.getMetaValue().toUpperCase(Locale.ROOT).contains("PUBLICATION"))
                .toList());
        tabsData.put("PATENTS", activities.stream()
                .filter(a -> a.getMetaValue() != null && a.getMetaValue().toUpperCase(Locale.ROOT).contains("PATENT"))
                .toList());
        tabsData.put("ACTIVITIES", activities);
        tabsData.put("AWARDS", activities.stream()
                .filter(a -> a.getMetaValue() != null && a.getMetaValue().toUpperCase(Locale.ROOT).contains("AWARD"))
                .toList());
        tabsData.put("ADVISORS", Map.of("advisorName", advisorName, "advisorEmail", advisorEmail, "department", safeStr(dept)));
        tabsData.put("DISCIPLINE_ISSUES", discipline);
        tabsData.put("COURSES", courses);

        return new KlerpProfileTabsResponse(
                KlerpPortalCatalog.STUDENT_PROFILE_TABS,
                bioCard,
                personalInfo,
                tabsData
        );
    }

    private static String safeStr(String value) {
        return value == null ? "" : value;
    }

    @GetMapping("/me/date-summary")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public ProfileDateSummaryResponse getMyDateSummary(
            @RequestParam(required = false) LocalDate date,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        LocalDate selectedDate = date == null ? LocalDate.now() : date;
        String dayCode = selectedDate.getDayOfWeek().name().substring(0, 3);
        String dayFull = selectedDate.getDayOfWeek().name();
        String academicTerm = resolveAcademicTermForDate(selectedDate);
        Role role = user.getRole();

        // 1. Timetable / Section Schedule Function for Selected Weekday
        List<DateScheduleItem> scheduledClasses = resolveScheduledClassesForDate(user, role, dayCode);

        // 2. Attendance Function for Selected Date
        List<DateAttendanceItem> attendanceRecords = resolveAttendanceForDate(user, role, selectedDate);

        // 3. Hostel Gate Pass Validity Function for Selected Date
        List<ProfileResponse.GatePassSummary> activePasses = resolveActivePassesForDate(user, role, selectedDate);

        // 4. Fee Payments Captured on Selected Date & Compliance Status
        List<DatePaymentItem> paymentsOnDate = resolvePaymentsForDate(user, role, selectedDate);

        // 5. Assignments Due Around Selected Date
        List<DateAssignmentItem> assignmentsDue = resolveAssignmentsForDate(selectedDate);

        // 6. Date-Driven ERP Readiness & Action Summary
        Student student = role == Role.STUDENT ? studentRepository.findByUser(user).orElse(null) : null;
        double currentFeeDue = student != null && student.getFeeDue() != null ? student.getFeeDue() : 0.0;
        boolean suspendedOnDate = user.isSuspended() && (user.getSuspendedUntil() == null
                || !user.getSuspendedUntil().toLocalDate().isBefore(selectedDate));

        List<DateFunctionCheck> checks = buildDateFunctionChecks(
                user, role, selectedDate, dayCode, currentFeeDue, suspendedOnDate,
                scheduledClasses, attendanceRecords, activePasses, paymentsOnDate, assignmentsDue
        );

        return new ProfileDateSummaryResponse(
                selectedDate,
                LocalDateTime.now(),
                dayCode,
                dayFull,
                academicTerm,
                suspendedOnDate,
                currentFeeDue,
                scheduledClasses,
                attendanceRecords,
                activePasses,
                paymentsOnDate,
                assignmentsDue,
                checks
        );
    }

    private List<DateScheduleItem> resolveScheduledClassesForDate(User user, Role role, String dayCode) {
        if ("SUN".equals(dayCode)) {
            return List.of();
        }
        if (role == Role.STUDENT && registrationRepository != null) {
            return registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(user.getUsername()).stream()
                    .filter(r -> SemesterCourseRegistrationService.isSavedStatus(r.getStatus()))
                    .filter(r -> matchesDayPattern(r.getDayPattern(), r.getSlotCode(), dayCode))
                    .map(r -> new DateScheduleItem(
                            r.getCourseCode(),
                            r.getCourseName(),
                            r.getSectionCode() == null ? "S11" : r.getSectionCode(),
                            r.getSlotCode(),
                            r.getTimeFrame(),
                            r.getRoom(),
                            r.getInstructor(),
                            r.getSemester()
                    ))
                    .toList();
        }
        if (sectionRepository != null) {
            return sectionRepository.findByActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc().stream()
                    .filter(s -> role != Role.FACULTY
                            || (s.getFacultyUsername() != null && s.getFacultyUsername().equalsIgnoreCase(user.getUsername()))
                            || (s.getFacultyUsername() == null && s.getFacultyName() != null
                            && user.getName() != null && s.getFacultyName().equalsIgnoreCase(user.getName())))
                    .filter(s -> matchesDayPattern(s.getDayPattern(), s.getSlotCode(), dayCode))
                    .limit(12)
                    .map(s -> new DateScheduleItem(
                            s.getCourseCode(),
                            s.getCourseName(),
                            s.getSectionCode(),
                            s.getSlotCode(),
                            s.getTimeFrame(),
                            s.getRoom(),
                            s.getFacultyName(),
                            s.getSemester()
                    ))
                    .toList();
        }
        return List.of();
    }

    private List<DateAttendanceItem> resolveAttendanceForDate(User user, Role role, LocalDate selectedDate) {
        if (attendanceRepository == null) {
            return List.of();
        }
        if (role == Role.STUDENT) {
            Student student = studentRepository.findByUser(user).orElse(null);
            if (student == null) return List.of();
            return attendanceRepository.findByStudentId(student.getId()).stream()
                    .filter(a -> Objects.equals(a.getDate(), selectedDate))
                    .map(a -> new DateAttendanceItem(
                            a.getCourseCode() != null ? a.getCourseCode() : (a.getSubject() != null ? a.getSubject().getCode() : "GEN"),
                            a.getSubject() != null ? a.getSubject().getName() : a.getCourseCode(),
                            a.getSectionCode(),
                            a.getStatus() == null ? "PRESENT" : a.getStatus().name(),
                            a.getMarkedBy(),
                            a.getSemester()
                    ))
                    .toList();
        }
        return attendanceRepository.findAll().stream()
                .filter(a -> Objects.equals(a.getDate(), selectedDate))
                .filter(a -> role != Role.FACULTY
                        || (a.getMarkedBy() != null && a.getMarkedBy().equalsIgnoreCase(user.getUsername())))
                .limit(20)
                .map(a -> new DateAttendanceItem(
                        a.getCourseCode() != null ? a.getCourseCode() : (a.getSubject() != null ? a.getSubject().getCode() : "GEN"),
                        a.getSubject() != null ? a.getSubject().getName() : a.getCourseCode(),
                        a.getSectionCode(),
                        a.getStatus() == null ? "PRESENT" : a.getStatus().name(),
                        a.getStudent() != null ? a.getStudent().getInstitutionalId() : a.getMarkedBy(),
                        a.getSemester()
                ))
                .toList();
    }

    private List<ProfileResponse.GatePassSummary> resolveActivePassesForDate(User user, Role role, LocalDate selectedDate) {
        if (gatePassRepository == null) {
            return List.of();
        }
        List<HostelGatePass> source = role == Role.STUDENT
                ? gatePassRepository.findByStudentUsernameOrderByOutTimeDesc(user.getUsername())
                : role==Role.WARDEN ? scopedWardenPasses(user) : gatePassRepository.findTop5ByOrderByOutTimeDesc();
        return source.stream()
                .filter(gp -> gp.getOutTime() != null && !gp.getOutTime().toLocalDate().isAfter(selectedDate))
                .filter(gp -> gp.getExpectedReturn() == null || !gp.getExpectedReturn().toLocalDate().isBefore(selectedDate))
                .map(this::toGatePassSummary)
                .toList();
    }

    private List<DatePaymentItem> resolvePaymentsForDate(User user, Role role, LocalDate selectedDate) {
        if (paymentTransactionRepository == null) {
            return List.of();
        }
        List<PaymentTransaction> source = role == Role.STUDENT
                ? paymentTransactionRepository.findByStudentUsernameOrderByCreatedAtDesc(user.getUsername())
                : paymentTransactionRepository.findAll();
        return source.stream()
                .filter(tx -> tx.getCreatedAt() != null && Objects.equals(tx.getCreatedAt().toLocalDate(), selectedDate))
                .limit(15)
                .map(tx -> new DatePaymentItem(
                        tx.getReceiptNo(),
                        tx.getFeeHead(),
                        tx.getAmountPaise() == null ? 0.0 : tx.getAmountPaise() / 100.0,
                        tx.getStatus(),
                        tx.getSemester()
                ))
                .toList();
    }

    private List<DateAssignmentItem> resolveAssignmentsForDate(LocalDate selectedDate) {
        if (assignmentRepository == null) {
            return List.of();
        }
        LocalDate horizon = selectedDate.plusDays(7);
        return assignmentRepository.findAll().stream()
                .filter(a -> a.getDeadline() != null)
                .filter(a -> {
                    LocalDate due = a.getDeadline().toLocalDate();
                    return !due.isBefore(selectedDate) && !due.isAfter(horizon);
                })
                .limit(10)
                .map(a -> new DateAssignmentItem(
                        a.getId(),
                        a.getTitle(),
                        a.getCourse() != null ? a.getCourse().getName() : "General",
                        a.getPriority(),
                        a.getDeadline()
                ))
                .toList();
    }

    private List<DateFunctionCheck> buildDateFunctionChecks(
            User user,
            Role role,
            LocalDate selectedDate,
            String dayCode,
            double feeDue,
            boolean suspendedOnDate,
            List<DateScheduleItem> classes,
            List<DateAttendanceItem> attendance,
            List<ProfileResponse.GatePassSummary> passes,
            List<DatePaymentItem> payments,
            List<DateAssignmentItem> assignments
    ) {
        List<DateFunctionCheck> checks = new ArrayList<>();
        checks.add(new DateFunctionCheck(
                "TIMETABLE",
                "Class Schedule Lookup (" + dayCode + ")",
                "SUN".equals(dayCode)
                        ? "Sunday holiday — no regular classes scheduled."
                        : classes.size() + " scheduled course slot(s) on " + selectedDate + " (" + dayCode + ").",
                classes.isEmpty() ? "INFO" : "ACTIVE",
                "/portal/klerp/timetable",
                "Open Timetable"
        ));

        if (role == Role.FACULTY) {
            checks.add(new DateFunctionCheck(
                    "ATTENDANCE",
                    "Faculty Date Attendance",
                    attendance.isEmpty()
                            ? "No attendance saved yet for " + selectedDate + ". Launch attendance register for this date."
                            : attendance.size() + " student attendance mark(s) recorded by you on " + selectedDate + ".",
                    attendance.isEmpty() ? "ACTION" : "OK",
                    "/portal/faculty/attendance?date=" + selectedDate,
                    "Mark Attendance (" + selectedDate + ")"
            ));
        } else {
            checks.add(new DateFunctionCheck(
                    "ATTENDANCE",
                    "Daily Attendance Log",
                    attendance.isEmpty()
                            ? "No attendance records logged on " + selectedDate + "."
                            : attendance.size() + " attendance entry/entries recorded on " + selectedDate + ".",
                    attendance.isEmpty() ? "INFO" : "OK",
                    role == Role.STUDENT ? "/portal/student/attendance" : "/portal/faculty/attendance",
                    role == Role.STUDENT ? "View Attendance" : "Open Attendance"
            ));
        }

        if (role == Role.STUDENT) {
            checks.add(new DateFunctionCheck(
                    "FINANCE",
                    "Fee Clearance Status",
                    feeDue > 0
                            ? "Pending INR " + Math.round(feeDue) + " due as of " + selectedDate + "."
                            : "INR 0 due · Cleared for Registration & Hall Ticket (" + payments.size() + " receipt(s) on " + selectedDate + ").",
                    feeDue > 0 ? "WARN" : "OK",
                    "/portal/finance/fees",
                    feeDue > 0 ? "Pay Fees Now" : "Fee Ledger"
            ));
        } else {
            checks.add(new DateFunctionCheck(
                    "FINANCE",
                    "Date Fee Transactions",
                    payments.size() + " Razorpay transaction(s) recorded on " + selectedDate + ".",
                    payments.isEmpty() ? "INFO" : "OK",
                    "/portal/finance/fees",
                    "View Finance"
            ));
        }

        checks.add(new DateFunctionCheck(
                "HOSTEL_COMPLIANCE",
                "Gate Pass & Account Compliance",
                (suspendedOnDate ? "Account suspension active on " + selectedDate + ". " : "Account compliant on " + selectedDate + ". ")
                        + passes.size() + " active hostel out-pass(es) · " + assignments.size() + " upcoming deadline(s).",
                suspendedOnDate ? "WARN" : "OK",
                role == Role.WARDEN || role == Role.ADMIN ? "/portal/services/hostel" : "/portal/student/hostel",
                "Hostel & Passes"
        ));

        return checks;
    }

    private static boolean matchesDayPattern(String dayPattern, String slotCode, String dayCode) {
        if ("WEEKEND".equalsIgnoreCase(slotCode) && "SAT".equalsIgnoreCase(dayCode)) {
            return true;
        }
        if (dayPattern == null || dayPattern.isBlank()) {
            return false;
        }
        return Arrays.stream(dayPattern.toUpperCase(Locale.ROOT).split("[,\\s/]+"))
                .anyMatch(token -> token.equals(dayCode));
    }

    private static String resolveAcademicTermForDate(LocalDate date) {
        int year = date.getYear();
        int month = date.getMonthValue();
        if (month >= 6) {
            String nextTwo = String.valueOf((year + 1) % 100);
            if (nextTwo.length() == 1) nextTwo = "0" + nextTwo;
            return year + "-" + nextTwo + " ODD";
        }
        String prevYear = String.valueOf(year - 1);
        String currTwo = String.valueOf(year % 100);
        if (currTwo.length() == 1) currTwo = "0" + currTwo;
        return prevYear + "-" + currTwo + " EVEN";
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
        return userRepository.findByRole(Role.STUDENT).stream()
            .filter(student -> actor.getRole()!=Role.WARDEN || HostelScope.managesResident(actor,student)).count();
    }

    private List<HostelGatePass> scopedWardenPasses(User actor) {
        return gatePassRepository.findAll().stream().filter(p->HostelScope.managesPass(actor,p,userRepository))
            .sorted(java.util.Comparator.comparing(HostelGatePass::getOutTime,java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder()))).toList();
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

    public record DateScheduleItem(
            String courseCode,
            String courseName,
            String sectionCode,
            String slotCode,
            String timeFrame,
            String room,
            String instructor,
            String semester
    ) {}

    public record DateAttendanceItem(
            String courseCode,
            String subjectName,
            String sectionCode,
            String status,
            String referenceUser,
            String semester
    ) {}

    public record DatePaymentItem(
            String receiptNo,
            String feeHead,
            Double amountInr,
            String status,
            String semester
    ) {}

    public record DateAssignmentItem(
            Long id,
            String title,
            String courseName,
            String priority,
            LocalDateTime deadline
    ) {}

    public record DateFunctionCheck(
            String key,
            String title,
            String detail,
            String status,
            String actionPath,
            String actionLabel
    ) {}

    public record ProfileDateSummaryResponse(
            LocalDate selectedDate,
            LocalDateTime serverTimestamp,
            String dayCode,
            String dayFullName,
            String resolvedSemester,
            boolean suspendedOnDate,
            double outstandingFeeDue,
            List<DateScheduleItem> scheduledClasses,
            List<DateAttendanceItem> attendanceRecords,
            List<ProfileResponse.GatePassSummary> activePasses,
            List<DatePaymentItem> paymentsOnDate,
            List<DateAssignmentItem> assignmentsDue,
            List<DateFunctionCheck> executedChecks
    ) {}

    public record KlerpBioCard(
            String universityId,
            String studentName,
            String admissionDate,
            String dateOfBirth,
            String bloodGroup,
            String email,
            String heightCm,
            String weightKg,
            String regulation,
            String program
    ) {}

    public record KlerpPersonalInfo(
            String firstName,
            String middleName,
            String lastName,
            String gender,
            String fatherName,
            String motherName,
            String motherMaidenName,
            String maritalStatus,
            String motherTongue,
            String castCategory,
            String identification,
            String disability,
            String placeOfBirth,
            String tcStatus,
            String religion,
            String nationality,
            String majorDegree,
            String referredBy,
            String campus,
            String admissionType,
            String hostelStatus,
            String currentDepartment
    ) {}

    public record KlerpProfileTabsResponse(
            List<KlerpPortalCatalog.ProfileTabSpec> tabDefinitions,
            KlerpBioCard bioCard,
            KlerpPersonalInfo personalInformation,
            Map<String, Object> tabsData
    ) {}

    public record KlerpBioUpdateRequest(
            String firstName,
            String middleName,
            String lastName,
            String admissionDate,
            String heightCm,
            String weightKg,
            String regulation,
            String program,
            String motherMaidenName,
            String maritalStatus,
            String identificationMark,
            String disability,
            String placeOfBirth,
            String tcStatus,
            String religion,
            String majorDegree,
            String referredBy,
            String campus,
            String admissionType,
            String hostelStatus,
            String currentDepartment,
            String advisorName,
            String advisorEmail
    ) {}
}
