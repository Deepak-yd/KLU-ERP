package com.nexus.backend.rbac;

import com.nexus.backend.model.*;
import com.nexus.backend.repository.AccessPackageRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

import static com.nexus.backend.model.DataScope.*;
import static com.nexus.backend.model.ErpModule.*;

@Service
public class AccessPackageService {

    public static final List<ModuleDescriptor> CONFIGURABLE_MODULES = List.of(
            new ModuleDescriptor(STUDENT_RECORDS, "Student Records", "Academic", "Student profiles, roll numbers, and academic summary"),
            new ModuleDescriptor(CURRICULUM, "Courses & Subjects", "Academic", "Course catalog, syllabus details, and subjects"),
            new ModuleDescriptor(TIMETABLE, "Time Tables", "Academic", "Class and exam timetables"),
            new ModuleDescriptor(ATTENDANCE, "Attendance", "Academic", "Attendance register and condonation requests"),
            new ModuleDescriptor(EXAMINATION, "Marks & Results", "Academic", "Marks entry, CSV upload, results, and hall tickets"),
            new ModuleDescriptor(LMS, "LMS & Uploads", "Academic", "Study materials, lecture notes, and assignments for students"),
            new ModuleDescriptor(ANALYTICS, "Dashboard", "Core", "Role-aware campus dashboard, academic metrics, and operational telemetry"),
            new ModuleDescriptor(HOSTEL, "Hostel & Gate Passes", "Campus", "Hostel rooms, out-pass requests, and approvals"),
            new ModuleDescriptor(INFRASTRUCTURE, "Maintenance Tickets", "Campus", "Hostel and campus maintenance complaints"),
            new ModuleDescriptor(FEES, "Fees & Payments", "Campus", "Fee ledgers, demands, and payment records"),
            new ModuleDescriptor(LIBRARY, "Library", "Campus", "Book catalog, borrowings, and dues"),
            new ModuleDescriptor(TRANSPORT, "Transport", "Campus", "Bus routes, passes, and timings"),
            new ModuleDescriptor(ADMISSION, "Admissions Desk", "Admissions", "Register students, process ₹15,000 fee, generate University IDs & onboarding codes"),
            new ModuleDescriptor(STUDENT_SERVICES, "Student Services", "Campus", "No-due clearance, support tickets, counselling, feedback"),
            new ModuleDescriptor(USER_CONFIG, "Users & Permissions", "Administration", "Create/edit/delete users, access packages, and audit logs")
    );

    private final AccessPackageRepository packageRepository;
    private final UserRepository userRepository;

    public AccessPackageService(AccessPackageRepository packageRepository, UserRepository userRepository) {
        this.packageRepository = packageRepository;
        this.userRepository = userRepository;
    }

    public List<ModuleDescriptor> getModuleMetadata() {
        return CONFIGURABLE_MODULES;
    }

    @Transactional(readOnly = true)
    public List<PackageResponse> getAllPackages() {
        List<User> allUsers = userRepository.findAll();
        Map<Long, Long> usage = new HashMap<>();
        for (User u : allUsers) {
            if (u.getAccessPackage() != null) {
                usage.merge(u.getAccessPackage().getId(), 1L, Long::sum);
            }
        }
        return packageRepository.findAll().stream()
                .sorted(Comparator.comparing(AccessPackage::isSystemDefault).reversed()
                        .thenComparing(AccessPackage::getTargetRole)
                        .thenComparing(AccessPackage::getName, String.CASE_INSENSITIVE_ORDER))
                .map(pkg -> toResponse(pkg, usage.getOrDefault(pkg.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public PackageResponse getPackage(Long id) {
        AccessPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Access package not found."));
        long assignedCount = userRepository.countByAccessPackageId(id);
        return toResponse(pkg, assignedCount);
    }

    @Transactional(readOnly = true)
    public AccessPackage getPackageEntityOrDefault(Long packageId, Role role) {
        if (packageId != null) {
            return packageRepository.findById(packageId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selected access package does not exist."));
        }
        return getDefaultPackageForRole(role);
    }

    @Transactional(readOnly = true)
    public AccessPackage getDefaultPackageForRole(Role role) {
        Role target = role == null ? Role.STUDENT : role;
        return packageRepository.findFirstByTargetRoleAndSystemDefaultTrue(target)
                .orElseGet(() -> packageRepository.findByTargetRole(target).stream().findFirst().orElse(null));
    }

    @Transactional
    public PackageResponse createPackage(PackageRequest request) {
        validatePackageRequest(request, null);
        LocalDateTime now = LocalDateTime.now();
        String code = normalizeCode(request.code() != null && !request.code().isBlank() ? request.code() : request.name());
        if (packageRepository.findByCode(code).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A package with code '" + code + "' already exists.");
        }

        AccessPackage pkg = AccessPackage.builder()
                .code(code)
                .name(request.name().trim())
                .description(request.description() == null ? "" : request.description().trim())
                .targetRole(request.targetRole())
                .systemDefault(false)
                .createdAt(now)
                .updatedAt(now)
                .permissions(new ArrayList<>())
                .build();

        applyPermissions(pkg, request.permissions());
        AccessPackage saved = packageRepository.save(pkg);
        return toResponse(saved, 0L);
    }

    @Transactional
    public PackageResponse updatePackage(Long id, PackageRequest request) {
        AccessPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Access package not found."));
        validatePackageRequest(request, id);

        pkg.setName(request.name().trim());
        pkg.setDescription(request.description() == null ? "" : request.description().trim());
        if (!pkg.isSystemDefault() && request.targetRole() != null) {
            pkg.setTargetRole(request.targetRole());
        }
        pkg.setUpdatedAt(LocalDateTime.now());
        applyPermissions(pkg, request.permissions());
        AccessPackage saved = packageRepository.save(pkg);
        return toResponse(saved, userRepository.countByAccessPackageId(id));
    }

    @Transactional
    public void deletePackage(Long id) {
        AccessPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Access package not found."));
        if (pkg.isSystemDefault()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Built-in default packages cannot be deleted. You can edit their permissions instead.");
        }
        long assigned = userRepository.countByAccessPackageId(id);
        if (assigned > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete package while " + assigned + " user(s) are assigned to it. Reassign those users first.");
        }
        packageRepository.delete(pkg);
    }

    @Transactional
    public void ensureDefaultPackages() {
        ensurePackage("ADMIN_PACKAGE", "Admin Package",
                "Full system access: user CRUD, package & permission management, academic, LMS, and hostel control.",
                Role.ADMIN, defaultAdminPermissions());

        ensurePackage("STUDENT_PACKAGE", "Student Package",
                "Student academic portal: view-only access to courses, attendance, marks, timetable, and materials uploaded by faculty. Cannot edit academic records.",
                Role.STUDENT, defaultStudentPermissions());

        ensurePackage("FACULTY_PACKAGE", "Faculty Package",
                "Faculty academic portal: view, edit, and upload courses, materials, assignments, attendance, and marks for students.",
                Role.FACULTY, defaultFacultyPermissions());

        ensurePackage("WARDEN_PACKAGE", "Warden Package",
                "Hostel warden portal: manage hostel rooms, approve/reject student gate passes, handle maintenance tickets, and view student hostel info.",
                Role.WARDEN, defaultWardenPermissions());

        ensurePackage("ADMISSION_PACKAGE", "Admission Package",
                "Admissions office portal: register new students, collect INR 15,000 Razorpay registration fees, generate sequential University Register IDs, and issue single-use onboarding codes.",
                Role.ADMISSION, defaultAdmissionPermissions());

        // Upgrade existing ADMIN_PACKAGE with any newly introduced configurable modules (such as ADMISSION)
        packageRepository.findByCode("ADMIN_PACKAGE").ifPresent(adminPkg -> {
            Set<ErpModule> present = EnumSet.noneOf(ErpModule.class);
            if (adminPkg.getPermissions() != null) {
                for (AccessPackagePermission p : adminPkg.getPermissions()) {
                    if (p.getModule() != null) present.add(p.getModule());
                }
            }
            boolean added = false;
            for (ModuleDescriptor m : CONFIGURABLE_MODULES) {
                if (!present.contains(m.module())) {
                    adminPkg.getPermissions().add(AccessPackagePermission.builder()
                            .accessPackage(adminPkg)
                            .module(m.module())
                            .dataScope(ALL)
                            .canView(true).canCreate(true).canEdit(true).canUpload(true)
                            .canDelete(true).canApprove(true).canExport(true)
                            .build());
                    added = true;
                }
            }
            if (added) {
                adminPkg.setUpdatedAt(LocalDateTime.now());
                packageRepository.save(adminPkg);
            }
        });

        // Attach default package to any existing users missing one
        for (User user : userRepository.findAll()) {
            if (user.getAccessPackage() == null) {
                AccessPackage defPkg = getDefaultPackageForRole(user.getRole());
                if (defPkg != null) {
                    user.setAccessPackage(defPkg);
                    userRepository.save(user);
                }
            }
        }
    }

    private void ensurePackage(String code, String name, String desc, Role role, List<PermissionEntryDto> perms) {
        if (packageRepository.findByCode(code).isPresent()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        AccessPackage pkg = AccessPackage.builder()
                .code(code)
                .name(name)
                .description(desc)
                .targetRole(role)
                .systemDefault(true)
                .createdAt(now)
                .updatedAt(now)
                .permissions(new ArrayList<>())
                .build();
        applyPermissions(pkg, perms);
        packageRepository.save(pkg);
    }

    private List<PermissionEntryDto> defaultAdminPermissions() {
        List<PermissionEntryDto> list = new ArrayList<>();
        for (ModuleDescriptor m : CONFIGURABLE_MODULES) {
            list.add(new PermissionEntryDto(m.module(), ALL, true, true, true, true, true, true, true));
        }
        return list;
    }

    private List<PermissionEntryDto> defaultStudentPermissions() {
        return List.of(
                // Academic: VIEW ONLY (cannot edit, create, upload, delete, or approve)
                new PermissionEntryDto(STUDENT_RECORDS, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(CURRICULUM, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(TIMETABLE, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(ATTENDANCE, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(EXAMINATION, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(LMS, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(ANALYTICS, SELF, true, false, false, false, false, false, false),
                // Campus/Hostel: view + submit own requests
                new PermissionEntryDto(HOSTEL, SELF, true, true, false, false, false, false, false),
                new PermissionEntryDto(INFRASTRUCTURE, SELF, true, true, false, false, false, false, false),
                new PermissionEntryDto(FEES, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(LIBRARY, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(TRANSPORT, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(STUDENT_SERVICES, SELF, true, true, false, false, false, false, false)
        );
    }

    private List<PermissionEntryDto> defaultFacultyPermissions() {
        return List.of(
                // Academic: view, create, edit, and upload for students
                new PermissionEntryDto(STUDENT_RECORDS, DEPT, true, false, false, false, false, false, false),
                new PermissionEntryDto(CURRICULUM, DEPT, true, true, true, true, false, false, false),
                new PermissionEntryDto(TIMETABLE, DEPT, true, false, true, false, false, false, false),
                new PermissionEntryDto(ATTENDANCE, DEPT, true, true, true, true, false, false, false),
                new PermissionEntryDto(EXAMINATION, DEPT, true, true, true, true, false, false, false),
                new PermissionEntryDto(LMS, DEPT, true, true, true, true, true, false, false),
                new PermissionEntryDto(ANALYTICS, DEPT, true, false, false, false, false, false, false),
                // Campus: limited view/support
                new PermissionEntryDto(LIBRARY, SELF, true, false, false, false, false, false, false),
                new PermissionEntryDto(INFRASTRUCTURE, SELF, true, true, false, false, false, false, false),
                new PermissionEntryDto(STUDENT_SERVICES, DEPT, true, true, true, false, false, false, false)
        );
    }

    private List<PermissionEntryDto> defaultWardenPermissions() {
        return List.of(
                new PermissionEntryDto(HOSTEL, ALL, true, true, true, true, true, true, true),
                new PermissionEntryDto(INFRASTRUCTURE, ALL, true, true, true, true, false, true, false),
                new PermissionEntryDto(STUDENT_RECORDS, ALL, true, false, false, false, false, false, false),
                new PermissionEntryDto(STUDENT_SERVICES, ALL, true, true, true, false, false, true, false),
                new PermissionEntryDto(ATTENDANCE, ALL, true, false, false, false, false, false, false),
                new PermissionEntryDto(ANALYTICS, ALL, true, false, false, false, false, false, false)
        );
    }

    private List<PermissionEntryDto> defaultAdmissionPermissions() {
        return List.of(
                new PermissionEntryDto(ADMISSION, ALL, true, true, true, true, false, true, true),
                new PermissionEntryDto(STUDENT_RECORDS, ALL, true, false, false, false, false, false, false),
                new PermissionEntryDto(FEES, ALL, true, true, false, false, false, false, true),
                new PermissionEntryDto(ANALYTICS, ALL, true, false, false, false, false, false, false)
        );
    }

    private void applyPermissions(AccessPackage pkg, List<PermissionEntryDto> entries) {
        pkg.getPermissions().clear();
        if (entries == null) {
            return;
        }
        Set<ErpModule> seen = EnumSet.noneOf(ErpModule.class);
        for (PermissionEntryDto dto : entries) {
            if (dto == null || dto.module() == null || !seen.add(dto.module())) {
                continue;
            }
            if (!dto.anyActionEnabled()) {
                continue;
            }
            pkg.getPermissions().add(AccessPackagePermission.builder()
                    .accessPackage(pkg)
                    .module(dto.module())
                    .dataScope(dto.dataScope() == null ? SELF : dto.dataScope())
                    .canView(dto.canView())
                    .canCreate(dto.canCreate())
                    .canEdit(dto.canEdit())
                    .canUpload(dto.canUpload())
                    .canDelete(dto.canDelete())
                    .canApprove(dto.canApprove())
                    .canExport(dto.canExport())
                    .build());
        }
    }

    private void validatePackageRequest(PackageRequest request, Long existingId) {
        if (request == null || request.name() == null || request.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Package name is required.");
        }
        if (existingId == null && request.targetRole() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target role (ADMIN, STUDENT, FACULTY, WARDEN, ADMISSION) is required.");
        }
    }

    private String normalizeCode(String raw) {
        String code = raw.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_").replaceAll("^_|_$", "");
        return code.isEmpty() ? "CUSTOM_PACKAGE" : code;
    }

    public static PackageResponse toResponse(AccessPackage pkg, long assignedUserCount) {
        List<PermissionEntryDto> perms = pkg.getPermissions().stream()
                .sorted(Comparator.comparing(p -> p.getModule().name()))
                .map(p -> new PermissionEntryDto(
                        p.getModule(),
                        p.getDataScope(),
                        p.isCanView(),
                        p.isCanCreate(),
                        p.isCanEdit(),
                        p.isCanUpload(),
                        p.isCanDelete(),
                        p.isCanApprove(),
                        p.isCanExport()
                ))
                .toList();
        return new PackageResponse(
                pkg.getId(),
                pkg.getCode(),
                pkg.getName(),
                pkg.getDescription(),
                pkg.getTargetRole(),
                pkg.isSystemDefault(),
                assignedUserCount,
                perms
        );
    }

    public record ModuleDescriptor(ErpModule module, String label, String category, String description) {}

    public record PermissionEntryDto(
            ErpModule module,
            DataScope dataScope,
            boolean canView,
            boolean canCreate,
            boolean canEdit,
            boolean canUpload,
            boolean canDelete,
            boolean canApprove,
            boolean canExport
    ) {
        public boolean anyActionEnabled() {
            return canView || canCreate || canEdit || canUpload || canDelete || canApprove || canExport;
        }
    }

    public record PackageRequest(
            String code,
            String name,
            String description,
            Role targetRole,
            List<PermissionEntryDto> permissions
    ) {}

    public record PackageResponse(
            Long id,
            String code,
            String name,
            String description,
            Role targetRole,
            boolean systemDefault,
            long assignedUserCount,
            List<PermissionEntryDto> permissions
    ) {}
}
