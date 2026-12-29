package com.nexus.backend.admissions;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.service.StudentOnboardingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admissions")
@CrossOrigin(origins = "*")
public class AdmissionController {

    private final AdmissionApplicationRepository applicationRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final InstitutionalIdService idService;
    private final PasswordEncoder passwordEncoder;
    private final EventBusService eventBusService;
    private final AuditService auditService;
    private final AccessPackageService accessPackageService;
    private final AdmissionRegistrationService registrationService;

    @Autowired
    public AdmissionController(
            AdmissionApplicationRepository applicationRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            InstitutionalIdService idService,
            PasswordEncoder passwordEncoder,
            EventBusService eventBusService,
            AuditService auditService,
            AccessPackageService accessPackageService,
            AdmissionRegistrationService registrationService
    ) {
        this.applicationRepository = applicationRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.idService = idService;
        this.passwordEncoder = passwordEncoder;
        this.eventBusService = eventBusService;
        this.auditService = auditService;
        this.accessPackageService = accessPackageService;
        this.registrationService = registrationService;
    }

    @GetMapping("/metadata")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.VIEW)
    public AdmissionRegistrationService.AdmissionMetadataResponse getMetadata() {
        return registrationService.getMetadata();
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.VIEW)
    public List<AdmissionRegistrationService.AdmissionApplicationView> listApplications() {
        return registrationService.listApplications();
    }

    @PostMapping("/register/initiate")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionRegistrationService.InitiateRegistrationResponse initiateRegistration(
            @RequestBody AdmissionRegistrationService.RegisterStudentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.initiateRegistration(request, actor);
    }

    @PostMapping("/{id}/finalize")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionRegistrationService.FinalizeRegistrationResponse finalizeRegistration(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.finalizeRegistration(id, actor);
    }

    @PostMapping("/{id}/regenerate-code")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.EDIT)
    public StudentOnboardingService.IssuedOnboardingCode regenerateCode(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        String actor = userDetails == null ? "ADMISSION" : userDetails.getUsername();
        return registrationService.regenerateOnboardingCode(id, actor);
    }

    @PostMapping("/apply")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.CREATE)
    public AdmissionApplication apply(@RequestBody ApplyRequest request) {
        return applicationRepository.save(AdmissionApplication.builder()
                .applicantName(request.applicantName())
                .email(request.email())
                .department(request.department())
                .admissionYear(request.admissionYear() == null ? 2026 : request.admissionYear())
                .entranceScore(request.entranceScore())
                .quotaCategory(request.quotaCategory() == null ? "GENERAL" : request.quotaCategory())
                .status("APPLIED")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.EDIT)
    public AdmissionApplication verifyDocuments(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        AdmissionApplication app = getApp(id);
        app.setStatus("DOCS_VERIFIED");
        app.setVerifiedBy(userDetails.getUsername());
        return applicationRepository.save(app);
    }

    @PostMapping("/{id}/approve-merit")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.APPROVE)
    public AdmissionApplication approveMerit(@PathVariable Long id, @RequestParam(defaultValue = "1") int rank) {
        AdmissionApplication app = getApp(id);
        app.setMeritRank(rank);
        app.setStatus("MERIT_APPROVED");
        return applicationRepository.save(app);
    }

    @PostMapping("/{id}/enrol")
    @PreAuthorize("hasAnyRole('ADMIN', 'ADMISSION')")
    @RequirePermission(module = ErpModule.ADMISSION, action = PermissionAction.APPROVE)
    @Transactional
    public AdmissionApplication confirmEnrolment(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        AdmissionApplication app = getApp(id);
        String studentId = idService.nextStudentId(app.getAdmissionYear(), app.getDepartment());
        String tempPassword = UUID.randomUUID().toString().substring(0, 12);

        User studentUser = userRepository.save(User.builder()
                .username(studentId)
                .password(passwordEncoder.encode(tempPassword))
                .role(Role.STUDENT)
                .name(app.getApplicantName())
                .email(app.getEmail())
                .department(app.getDepartment())
                .accessPackage(accessPackageService.getDefaultPackageForRole(Role.STUDENT))
                .active(true)
                .build());

        studentRepository.save(Student.builder()
                .name(app.getApplicantName())
                .institutionalId(studentId)
                .admissionYear(app.getAdmissionYear())
                .branch(app.getDepartment())
                .user(studentUser)
                .cgpa(0.0)
                .feeDue(50000.0)
                .attendancePercentage(100)
                .completionPercentage(0)
                .activeCoursesCount(0)
                .build());

        app.setStatus("ENROLLED");
        app.setEnrolledStudentId(studentId);
        AdmissionApplication saved = applicationRepository.save(app);

        auditService.record(userDetails.getUsername(), userDetails.getUsername(), ErpModule.ADMISSION,
                "AdmissionApplication", String.valueOf(id), "ENROL_STUDENT", "INFO",
                "Enrolled " + studentId, "MERIT_APPROVED", "ENROLLED");

        eventBusService.publish(DomainEventType.ADMISSION_CONFIRMED, ErpModule.ADMISSION,
                "STUDENT_RECORDS,FEES,HOSTEL", studentId, "{\"studentId\":\"" + studentId + "\"}");

        return saved;
    }

    private AdmissionApplication getApp(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found."));
    }

    public record ApplyRequest(String applicantName, String email, String department, Integer admissionYear, Double entranceScore, String quotaCategory) {}
}
