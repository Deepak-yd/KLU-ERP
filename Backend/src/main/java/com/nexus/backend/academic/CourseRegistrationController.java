package com.nexus.backend.academic;

import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/academic/registrations")
@CrossOrigin(origins = "*")
public class CourseRegistrationController {

    private final SemesterCourseRegistrationService registrationService;
    private final CourseRegistrationRepository registrationRepository;
    private final UserRepository userRepository;

    public CourseRegistrationController(
            SemesterCourseRegistrationService registrationService,
            CourseRegistrationRepository registrationRepository,
            UserRepository userRepository
    ) {
        this.registrationService = registrationService;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/workspace")
    @PreAuthorize("hasRole('STUDENT')")
    public SemesterCourseRegistrationService.StudentWorkspaceResponse getWorkspace(
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String mode,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User studentUser = getCurrentUser(userDetails);
        return registrationService.getStudentWorkspace(studentUser, semester, mode);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public List<CourseRegistration> myRegistrations(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        List<CourseRegistration> all = registrationRepository.findByStudentUsernameOrderByCreatedAtDesc(userDetails.getUsername());
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        if (allY && allS) {
            return all;
        }
        return all.stream()
                .filter(r -> !"REJECTED".equalsIgnoreCase(r.getStatus()))
                .filter(r -> SemesterCourseRegistrationService.matchesYearAndSemester(r.getSemester(), academicYear, semester))
                .toList();
    }

    @GetMapping("/timetable")
    @PreAuthorize("isAuthenticated()")
    public SemesterCourseRegistrationService.TimetableWorkspaceResponse getTimetable(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String studentIdentifier,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return registrationService.getTimetableWorkspace(actor, academicYear, semester, studentIdentifier);
    }

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public CourseRegistration registerCourse(
            @RequestBody SemesterCourseRegistrationService.RegisterCourseRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User studentUser = getCurrentUser(userDetails);
        return registrationService.registerCourse(studentUser, request);
    }

    @PostMapping("/save")
    @PreAuthorize("hasRole('STUDENT')")
    public SemesterCourseRegistrationService.StudentWorkspaceResponse saveSemesterRegistration(
            @RequestBody SaveRegistrationRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User studentUser = getCurrentUser(userDetails);
        return registrationService.saveSemesterRegistration(studentUser, request == null ? null : request.semester());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public Map<String, String> dropCourse(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User studentUser = getCurrentUser(userDetails);
        registrationService.dropCourse(studentUser, id);
        return Map.of("message", "Course removed from registration draft.");
    }

    @GetMapping("/offerings")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.VIEW)
    public List<SemesterCourseRegistrationService.OfferingView> listOfferings(
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String mode
    ) {
        return registrationService.listOfferings(semester, mode);
    }

    @GetMapping("/sections")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public SemesterCourseRegistrationService.SectionDirectoryResponse listSections(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String courseCode
    ) {
        return registrationService.listSections(academicYear, semester, courseCode);
    }

    @PostMapping("/sections/assign")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public CourseSection assignSectionFaculty(
            @RequestBody SemesterCourseRegistrationService.AssignSectionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return registrationService.assignSection(request, getCurrentUser(userDetails));
    }

    @PostMapping("/offerings")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.CREATE)
    public SemesterCourseOffering createOffering(
            @RequestBody SemesterCourseRegistrationService.CreateOfferingRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return registrationService.createOffering(request, getCurrentUser(userDetails));
    }

    @GetMapping("/access/{studentIdentifier}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.STUDENT_RECORDS, action = PermissionAction.VIEW)
    public SemesterCourseRegistrationService.StudentAccessOverview getStudentAccess(
            @PathVariable String studentIdentifier,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return registrationService.getScopedAccessOverview(studentIdentifier,getCurrentUser(userDetails));
    }

    @PostMapping("/access/grant")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public SemesterCourseRegistrationService.StudentAccessOverview grantAccess(
            @RequestBody AccessDecisionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return registrationService.grantSemesterAccess(
                request == null ? null : request.studentIdentifier(),
                request == null ? null : request.semester(),
                request == null ? null : request.remarks(),
                actor
        );
    }

    @PostMapping("/access/revoke")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public SemesterCourseRegistrationService.StudentAccessOverview revokeAccess(
            @RequestBody AccessDecisionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return registrationService.revokeSemesterAccess(
                request == null ? null : request.studentIdentifier(),
                request == null ? null : request.semester(),
                request == null ? null : request.remarks(),
                actor
        );
    }

    @PostMapping("/access/deregister")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @RequirePermission(module = ErpModule.CURRICULUM, action = PermissionAction.EDIT)
    public SemesterCourseRegistrationService.StudentAccessOverview deregisterCourses(
            @RequestBody DeregisterRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return registrationService.deregisterCourses(
                request == null ? null : request.studentIdentifier(),
                request == null ? null : request.semester(),
                request == null ? null : request.registrationId(),
                request == null ? null : request.remarks(),
                actor
        );
    }

    @PostMapping("/access/review")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    @RequirePermission(module=ErpModule.CURRICULUM,action=PermissionAction.EDIT)
    public SemesterCourseRegistrationService.StudentAccessOverview review(
        @RequestBody ReviewRequest request,@AuthenticationPrincipal UserDetails details) {
        return registrationService.reviewRegistration(request.studentIdentifier(),request.semester(),request.approve(),request.reason(),getCurrentUser(details));
    }
    public record ReviewRequest(String studentIdentifier,String semester,boolean approve,String reason) {}

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record SaveRegistrationRequest(String semester) {}
    public record AccessDecisionRequest(String studentIdentifier, String semester, String remarks) {}
    public record DeregisterRequest(String studentIdentifier, String semester, Long registrationId, String remarks) {}
}
