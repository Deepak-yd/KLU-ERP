package com.nexus.backend.controller;

import com.nexus.backend.admin.AdminService;
import com.nexus.backend.dto.AdminCourseResponse;
import com.nexus.backend.dto.AdminOverviewResponse;
import com.nexus.backend.dto.AdminUserRequest;
import com.nexus.backend.dto.AdminUserResponse;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.service.StudentOnboardingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final AccessPackageService accessPackageService;
    private final StudentOnboardingService onboardingService;
    private final UserRepository userRepository;

    public AdminController(
            AdminService adminService,
            AccessPackageService accessPackageService,
            StudentOnboardingService onboardingService,
            UserRepository userRepository
    ) {
        this.adminService = adminService;
        this.accessPackageService = accessPackageService;
        this.onboardingService = onboardingService;
        this.userRepository = userRepository;
    }

    // ---- Users CRUD ----
    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> getAllUsers(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Role role
    ) {
        return ResponseEntity.ok(adminService.getUsers(query, role));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<AdminUserResponse> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUser(id));
    }

    @PostMapping("/users")
    public ResponseEntity<AdminUserResponse> createUser(@RequestBody AdminUserRequest request) {
        return ResponseEntity.status(201).body(adminService.createUser(request));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<AdminUserResponse> updateUser(
            @PathVariable Long id,
            @RequestBody AdminUserRequest request
    ) {
        return ResponseEntity.ok(adminService.updateUser(id, request));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Map<String, String>> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        adminService.deleteUser(id, userDetails == null ? "ADMIN" : userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "User deleted successfully."));
    }

    @GetMapping("/users/onboarding-status")
    public ResponseEntity<Map<Long, StudentOnboardingService.OnboardingStatusSummary>> getOnboardingStatuses() {
        return ResponseEntity.ok(onboardingService.statusByUserId());
    }

    @PostMapping("/users/{id}/onboarding-code")
    public ResponseEntity<StudentOnboardingService.IssuedOnboardingCode> issueOnboardingCode(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student user not found."));
        String actor = userDetails == null ? "ADMIN" : userDetails.getUsername();
        return ResponseEntity.ok(onboardingService.issueCodeForStudent(target, actor));
    }

    // ---- Overview ----
    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewResponse> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    // ---- Courses CRUD ----
    @GetMapping("/courses")
    public ResponseEntity<List<AdminCourseResponse>> getCourses() {
        return ResponseEntity.ok(adminService.getCourses());
    }

    @PostMapping("/courses")
    public ResponseEntity<AdminCourseResponse> createCourse(@RequestBody AdminService.CourseRequest request) {
        return ResponseEntity.status(201).body(adminService.createCourse(request));
    }

    @PutMapping("/courses/{id}")
    public ResponseEntity<AdminCourseResponse> updateCourse(
            @PathVariable Long id,
            @RequestBody AdminService.CourseRequest request
    ) {
        return ResponseEntity.ok(adminService.updateCourse(id, request));
    }

    @DeleteMapping("/courses/{id}")
    public ResponseEntity<Map<String, String>> deleteCourse(@PathVariable Long id) {
        adminService.deleteCourse(id);
        return ResponseEntity.ok(Map.of("message", "Course deleted successfully."));
    }

    // ---- Access Packages CRUD ----
    @GetMapping("/modules")
    public ResponseEntity<List<AccessPackageService.ModuleDescriptor>> getModules() {
        return ResponseEntity.ok(accessPackageService.getModuleMetadata());
    }

    @GetMapping("/packages")
    public ResponseEntity<List<AccessPackageService.PackageResponse>> getPackages() {
        return ResponseEntity.ok(accessPackageService.getAllPackages());
    }

    @GetMapping("/packages/{id}")
    public ResponseEntity<AccessPackageService.PackageResponse> getPackage(@PathVariable Long id) {
        return ResponseEntity.ok(accessPackageService.getPackage(id));
    }

    @PostMapping("/packages")
    public ResponseEntity<AccessPackageService.PackageResponse> createPackage(
            @RequestBody AccessPackageService.PackageRequest request
    ) {
        return ResponseEntity.status(201).body(accessPackageService.createPackage(request));
    }

    @PutMapping("/packages/{id}")
    public ResponseEntity<AccessPackageService.PackageResponse> updatePackage(
            @PathVariable Long id,
            @RequestBody AccessPackageService.PackageRequest request
    ) {
        return ResponseEntity.ok(accessPackageService.updatePackage(id, request));
    }

    @DeleteMapping("/packages/{id}")
    public ResponseEntity<Map<String, String>> deletePackage(@PathVariable Long id) {
        accessPackageService.deletePackage(id);
        return ResponseEntity.ok(Map.of("message", "Access package deleted successfully."));
    }
}
