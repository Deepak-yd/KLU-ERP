package com.nexus.backend.controller;

import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.rbac.ModulePermission;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.AuditLogRepository;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import com.nexus.backend.repository.PeriodLockRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/rbac")
@CrossOrigin(origins = "*")
public class RbacController {

    @org.springframework.beans.factory.annotation.Autowired(required=false)
    private com.nexus.backend.institution.InstitutionService institutionService;
    private final UserRepository userRepository;
    private final PermissionMatrixService permissionMatrixService;
    private final DutyTagAssignmentRepository dutyTagRepository;
    private final PeriodLockRepository periodLockRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserPermissionOverrideRepository overrideRepository;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final DepartmentScopeGuard departmentScopeGuard;
    private final AccessPackageService accessPackageService;

    public RbacController(
            UserRepository userRepository,
            PermissionMatrixService permissionMatrixService,
            DutyTagAssignmentRepository dutyTagRepository,
            PeriodLockRepository periodLockRepository,
            AuditLogRepository auditLogRepository,
            UserPermissionOverrideRepository overrideRepository,
            SegregationOfDutyService sodService,
            AuditService auditService,
            DepartmentScopeGuard departmentScopeGuard,
            AccessPackageService accessPackageService
    ) {
        this.userRepository = userRepository;
        this.permissionMatrixService = permissionMatrixService;
        this.dutyTagRepository = dutyTagRepository;
        this.periodLockRepository = periodLockRepository;
        this.auditLogRepository = auditLogRepository;
        this.overrideRepository = overrideRepository;
        this.sodService = sodService;
        this.auditService = auditService;
        this.departmentScopeGuard = departmentScopeGuard;
        this.accessPackageService = accessPackageService;
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public RbacProfileResponse getMyRbacProfile(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        LocalDate today = LocalDate.now();
        List<DutyTagSummary> tags = dutyTagRepository.findByUserIdAndActiveTrue(user.getId()).stream()
                .filter(tag -> tag.isCurrentlyActive(today))
                .map(tag -> new DutyTagSummary(tag.getId(), tag.getTagType(), tag.getStartDate(), tag.getEndDate(), tag.getScopeRef()))
                .toList();

        Map<ErpModule, ModulePermission> perms = permissionMatrixService.getEffectivePermissions(user);
        Map<String, ModulePermission> serialized = perms.entrySet().stream()
                .collect(Collectors.toMap(e -> e.getKey().name(), Map.Entry::getValue));
        List<String> allowedModules = perms.keySet().stream().map(Enum::name).sorted().toList();
        List<LockedPeriodSummary> lockedPeriods = periodLockRepository.findByLockedTrue().stream()
                .map(lock -> new LockedPeriodSummary(lock.getModule().name(), lock.getPeriodKey(), lock.getLockedBy()))
                .toList();

        AccessPackage pkg = user.getAccessPackage() != null
                ? user.getAccessPackage()
                : accessPackageService.getDefaultPackageForRole(user.getRole());

        boolean hasOverrides = user.getId() != null && overrideRepository.existsByUserId(user.getId());

        return new RbacProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getRole(),
                pkg == null ? null : pkg.getId(),
                pkg == null ? null : pkg.getCode(),
                pkg == null ? null : pkg.getName(),
                hasOverrides,
                departmentScopeGuard.resolveDataScope(user),
                user.getDepartment(),
                user.getDepartment(),
                permissionMatrixService.canViewAuditLogs(user),
                user.isSuspended(),
                user.getSuspensionReason(),
                user.getSuspendedUntil(),
                tags,
                allowedModules,
                lockedPeriods,
                serialized,
                institutionService==null?List.of():institutionService.effective(user).stream().map(a->a.getResponsibility().name()).distinct().toList()
        );
    }

    @GetMapping("/duty-tags")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DutyTagAssignmentView> listDutyTags() {
        return dutyTagRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(DutyTagAssignmentView::from)
                .toList();
    }

    @PostMapping("/duty-tags")
    @PreAuthorize("hasRole('ADMIN')")
    public DutyTagAssignmentView assignDutyTag(
            @RequestBody AssignDutyTagRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        User target = userRepository.findByUsername(request.username())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target user not found."));
        DutyTagAssignment saved = dutyTagRepository.save(DutyTagAssignment.builder()
                .user(target)
                .tagType(request.tagType())
                .startDate(request.startDate() == null ? LocalDate.now() : request.startDate())
                .endDate(request.endDate())
                .scopeRef(request.scopeRef())
                .assignedBy(actor.getUsername())
                .active(true)
                .build());

        auditService.record(
                actor.getUsername(),
                actor.getRole().name(),
                ErpModule.USER_CONFIG,
                "DutyTagAssignment",
                String.valueOf(saved.getId()),
                "ASSIGN_DUTY_TAG",
                "INFO",
                "Assigned " + request.tagType() + " to " + target.getUsername(),
                null,
                request.tagType().name()
        );
        return DutyTagAssignmentView.from(saved);
    }

    @DeleteMapping("/duty-tags/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void revokeDutyTag(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        User actor = getCurrentUser(userDetails);
        DutyTagAssignment tag = dutyTagRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Duty tag not found."));
        tag.setActive(false);
        dutyTagRepository.save(tag);
        auditService.record(
                actor.getUsername(),
                actor.getRole().name(),
                ErpModule.USER_CONFIG,
                "DutyTagAssignment",
                String.valueOf(id),
                "REVOKE_DUTY_TAG",
                "WARNING",
                "Soft-revoked duty tag",
                tag.getTagType().name(),
                "INACTIVE"
        );
    }

    @GetMapping("/period-locks")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PeriodLock> listPeriodLocks() {
        return periodLockRepository.findAll(Sort.by(Sort.Direction.DESC, "lockedAt"));
    }

    @PostMapping("/period-locks/lock")
    @PreAuthorize("hasRole('ADMIN')")
    public PeriodLock lockPeriod(
            @RequestBody PeriodLockRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        PeriodLock lock = sodService.lockPeriod(request.module(), request.periodKey(), actor.getUsername());
        auditService.record(actor.getUsername(), actor.getRole().name(), request.module(),
                "PeriodLock", request.periodKey(), "LOCK_PERIOD", "WARNING",
                "Period locked", "OPEN", "LOCKED");
        return lock;
    }

    @PostMapping("/period-locks/reopen")
    @PreAuthorize("hasRole('ADMIN')")
    public PeriodLock reopenPeriod(
            @RequestBody PeriodReopenRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        PeriodLock lock = sodService.reopenPeriod(
                request.module(), request.periodKey(), actor.getUsername(), request.secondApproverUsername()
        );
        auditService.record(actor.getUsername(), actor.getRole().name(), request.module(),
                "PeriodLock", request.periodKey(), "REOPEN_PERIOD", "CRITICAL",
                "Period reopened", "LOCKED", "OPEN");
        return lock;
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("isAuthenticated()")
    public List<AuditLog> getAuditLogs(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = getCurrentUser(userDetails);
        if (!permissionMatrixService.canViewAuditLogs(actor)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Audit logs are restricted to administrators.");
        }
        return auditLogRepository.findAll(Sort.by(Sort.Direction.DESC, "timestamp"));
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record RbacProfileResponse(
            Long userId,
            String username,
            String name,
            Role role,
            Long packageId,
            String packageCode,
            String packageName,
            boolean hasCustomOverrides,
            DataScope dataScope,
            String department,
            String departmentId,
            boolean canViewAuditLogs,
            boolean suspended,
            String suspensionReason,
            LocalDateTime suspendedUntil,
            List<DutyTagSummary> dutyTags,
            List<String> allowedModules,
            List<LockedPeriodSummary> lockedPeriods,
            Map<String, ModulePermission> permissions,
            List<String> scopedResponsibilities
    ) {}

    public record LockedPeriodSummary(String module, String periodKey, String lockedBy) {}

    public record DutyTagSummary(Long id, DutyTagType tagType, LocalDate startDate, LocalDate endDate, String scopeRef) {}

    public record DutyTagAssignmentView(
            Long id,
            String username,
            String name,
            DutyTagType tagType,
            LocalDate startDate,
            LocalDate endDate,
            String scopeRef,
            String assignedBy,
            boolean active
    ) {
        static DutyTagAssignmentView from(DutyTagAssignment a) {
            return new DutyTagAssignmentView(
                    a.getId(),
                    a.getUser().getUsername(),
                    a.getUser().getName(),
                    a.getTagType(),
                    a.getStartDate(),
                    a.getEndDate(),
                    a.getScopeRef(),
                    a.getAssignedBy(),
                    a.isActive()
            );
        }
    }

    public record AssignDutyTagRequest(String username, DutyTagType tagType, LocalDate startDate, LocalDate endDate, String scopeRef) {}
    public record PeriodLockRequest(ErpModule module, String periodKey) {}
    public record PeriodReopenRequest(ErpModule module, String periodKey, String secondApproverUsername) {}
}
