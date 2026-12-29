package com.nexus.backend.rbac;

import com.nexus.backend.model.*;
import com.nexus.backend.repository.AccessPackageRepository;
import com.nexus.backend.repository.ApprovalDelegationRepository;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

import static com.nexus.backend.model.DataScope.*;
import static com.nexus.backend.model.ErpModule.*;
import static com.nexus.backend.model.PermissionAction.*;

@Service
public class PermissionMatrixService {

    private final DutyTagAssignmentRepository dutyTagRepository;
    private final ApprovalDelegationRepository delegationRepository;
    private final AccessPackageRepository accessPackageRepository;
    private final UserPermissionOverrideRepository overrideRepository;
    private final Map<Role, Map<ErpModule, ModulePermission>> defaultMatrix = new EnumMap<>(Role.class);

    public PermissionMatrixService(
            DutyTagAssignmentRepository dutyTagRepository,
            ApprovalDelegationRepository delegationRepository
    ) {
        this(dutyTagRepository, delegationRepository, null, null);
    }

    @Autowired
    public PermissionMatrixService(
            DutyTagAssignmentRepository dutyTagRepository,
            ApprovalDelegationRepository delegationRepository,
            AccessPackageRepository accessPackageRepository,
            UserPermissionOverrideRepository overrideRepository
    ) {
        this.dutyTagRepository = dutyTagRepository;
        this.delegationRepository = delegationRepository;
        this.accessPackageRepository = accessPackageRepository;
        this.overrideRepository = overrideRepository;
        initDefaultMatrix();
    }

    public Map<ErpModule, ModulePermission> getEffectivePermissions(User user) {
        if (user == null) {
            return Map.of();
        }
        Map<ErpModule, ModulePermission> effective = new EnumMap<>(ErpModule.class);

        // 1. Base permissions from assigned AccessPackage (or system default package for role)
        AccessPackage pkg = user.getAccessPackage();
        if (pkg == null && accessPackageRepository != null && user.getRole() != null) {
            pkg = accessPackageRepository.findFirstByTargetRoleAndSystemDefaultTrue(user.getRole()).orElse(null);
        }

        if (pkg != null && pkg.getPermissions() != null && !pkg.getPermissions().isEmpty()) {
            for (AccessPackagePermission p : pkg.getPermissions()) {
                Set<PermissionAction> actions = toActionSet(
                        p.isCanView(), p.isCanCreate(), p.isCanEdit(),
                        p.isCanUpload(), p.isCanDelete(), p.isCanApprove(), p.isCanExport()
                );
                if (!actions.isEmpty()) {
                    effective.put(p.getModule(), new ModulePermission(
                            Collections.unmodifiableSet(actions),
                            p.getDataScope() == null ? SELF : p.getDataScope(),
                            pkg.getName()
                    ));
                }
            }
        } else {
            effective.putAll(defaultMatrix.getOrDefault(user.getRole(), Map.of()));
        }

        // 2. Per-user overrides (Admin can grant OR revoke individual module permissions)
        if (overrideRepository != null && user.getId() != null) {
            for (UserPermissionOverride ov : overrideRepository.findByUserId(user.getId())) {
                Set<PermissionAction> actions = toActionSet(
                        ov.isCanView(), ov.isCanCreate(), ov.isCanEdit(),
                        ov.isCanUpload(), ov.isCanDelete(), ov.isCanApprove(), ov.isCanExport()
                );
                if (actions.isEmpty()) {
                    effective.remove(ov.getModule());
                } else {
                    effective.put(ov.getModule(), new ModulePermission(
                            Collections.unmodifiableSet(actions),
                            ov.getDataScope() == null ? SELF : ov.getDataScope(),
                            "Custom override"
                    ));
                }
            }
        }

        // 3. Active duty tags & delegations (if any exist)
        LocalDate today = LocalDate.now();
        if (user.getId() != null && dutyTagRepository != null) {
            for (DutyTagAssignment tag : dutyTagRepository.findByUserIdAndActiveTrue(user.getId())) {
                if (tag.isCurrentlyActive(today)) {
                    applyDutyTag(effective, tag.getTagType());
                }
            }
        }
        if (user.getId() != null && delegationRepository != null) {
            for (ApprovalDelegation delegation : delegationRepository.findByDelegateIdAndActiveTrue(user.getId())) {
                if (delegation.isCurrentlyActive(today)) {
                    ModulePermission delegatorPerm = getEffectivePermissions(delegation.getDelegator())
                            .get(delegation.getModule());
                    if (delegatorPerm != null && delegatorPerm.allows(APPROVE)) {
                        mergePermission(effective, delegation.getModule(),
                                ModulePermission.of(delegatorPerm.scope(), "Delegated approval", VIEW, APPROVE));
                    }
                }
            }
        }

        // 4. Active suspension lock: restrict ERP functions to VIEW-only while preserving read visibility
        if (user.isSuspended()) {
            Map<ErpModule, ModulePermission> locked = new EnumMap<>(ErpModule.class);
            effective.forEach((mod, perm) -> {
                if (perm.allows(VIEW)) {
                    locked.put(mod, ModulePermission.of(perm.scope(), "Suspended (View Only)", VIEW));
                }
            });
            return Collections.unmodifiableMap(locked);
        }

        return Collections.unmodifiableMap(effective);
    }

    public boolean hasPermission(User user, ErpModule module, PermissionAction action) {
        if (user == null || !user.isActive()) {
            return false;
        }
        ModulePermission permission = getEffectivePermissions(user).get(module);
        return permission != null && permission.allows(action);
    }

    public DataScope resolveModuleScope(User user, ErpModule module) {
        if (user == null) {
            return SELF;
        }
        ModulePermission permission = getEffectivePermissions(user).get(module);
        if (permission != null && permission.scope() != null) {
            return permission.scope();
        }
        return switch (user.getRole()) {
            case ADMIN, WARDEN, ADMISSION -> ALL;
            case FACULTY -> DEPT;
            case STUDENT -> SELF;
        };
    }

    public boolean canViewAuditLogs(User user) {
        if (user == null || !user.isActive()) {
            return false;
        }
        if (user.getRole() == Role.ADMIN) {
            return true;
        }
        return hasPermission(user, USER_CONFIG, VIEW);
    }

    private Set<PermissionAction> toActionSet(
            boolean view, boolean create, boolean edit,
            boolean upload, boolean delete, boolean approve, boolean export
    ) {
        EnumSet<PermissionAction> actions = EnumSet.noneOf(PermissionAction.class);
        if (view) actions.add(VIEW);
        if (create) actions.add(CREATE);
        if (edit) actions.add(EDIT);
        if (upload) actions.add(UPLOAD);
        if (delete) actions.add(DELETE);
        if (approve) actions.add(APPROVE);
        if (export) actions.add(EXPORT);
        return actions;
    }

    private void applyDutyTag(Map<ErpModule, ModulePermission> effective, DutyTagType tag) {
        switch (tag) {
            case MENTOR -> {
                mergePermission(effective, STUDENT_SERVICES, ModulePermission.of(SELF, "Mentee", VIEW));
                mergePermission(effective, ATTENDANCE, ModulePermission.of(SELF, "Mentee", VIEW));
                mergePermission(effective, EXAMINATION, ModulePermission.of(SELF, "Mentee", VIEW));
            }
            case CLASS_COORDINATOR -> {
                mergePermission(effective, ATTENDANCE, ModulePermission.of(DEPT, "Class Coordinator", VIEW, EDIT));
                mergePermission(effective, STUDENT_RECORDS, ModulePermission.of(DEPT, "Class Coordinator", VIEW));
            }
            case PAPER_SETTER, EVALUATOR, INVIGILATOR ->
                    mergePermission(effective, EXAMINATION, ModulePermission.of(DEPT, "Exam Duty", VIEW, CREATE, EDIT, UPLOAD));
            case WARDEN_IN_CHARGE ->
                    mergePermission(effective, HOSTEL, ModulePermission.of(ALL, "Warden-in-charge", VIEW, CREATE, EDIT, UPLOAD, APPROVE));
            case COMMITTEE_MEMBER ->
                    mergePermission(effective, STUDENT_SERVICES, ModulePermission.of(ALL, "Committee Member", VIEW, EDIT));
            case INTERNAL_AUDITOR -> {
                for (ErpModule mod : List.of(STUDENT_RECORDS, EXAMINATION, FEES, HOSTEL, LMS)) {
                    mergePermission(effective, mod, ModulePermission.of(ALL, "Internal Auditor", VIEW));
                }
            }
            default -> { }
        }
    }

    private void mergePermission(Map<ErpModule, ModulePermission> map, ErpModule module, ModulePermission addition) {
        map.merge(module, addition, ModulePermission::merge);
    }

    private void put(Role role, ErpModule module, ModulePermission perm) {
        defaultMatrix.computeIfAbsent(role, r -> new EnumMap<>(ErpModule.class)).put(module, perm);
    }

    private void initDefaultMatrix() {
        // ADMIN: full permissions on every module
        for (ErpModule mod : ErpModule.values()) {
            put(Role.ADMIN, mod, ModulePermission.of(ALL, "Admin Package", VIEW, CREATE, EDIT, UPLOAD, DELETE, APPROVE, EXPORT));
        }

        // STUDENT: academic modules are VIEW ONLY; own hostel/support requests can be created
        for (ErpModule mod : List.of(STUDENT_RECORDS, CURRICULUM, TIMETABLE, ATTENDANCE, EXAMINATION, LMS, ANALYTICS, FEES, LIBRARY, TRANSPORT)) {
            put(Role.STUDENT, mod, ModulePermission.of(SELF, "Student Package", VIEW));
        }
        for (ErpModule mod : List.of(HOSTEL, INFRASTRUCTURE, STUDENT_SERVICES)) {
            put(Role.STUDENT, mod, ModulePermission.of(SELF, "Student Package", VIEW, CREATE));
        }

        // FACULTY: academic modules allow VIEW, CREATE, EDIT, UPLOAD for students
        put(Role.FACULTY, STUDENT_RECORDS, ModulePermission.of(DEPT, "Faculty Package", VIEW));
        put(Role.FACULTY, CURRICULUM, ModulePermission.of(DEPT, "Faculty Package", VIEW, CREATE, EDIT, UPLOAD));
        put(Role.FACULTY, TIMETABLE, ModulePermission.of(DEPT, "Faculty Package", VIEW, EDIT));
        put(Role.FACULTY, ATTENDANCE, ModulePermission.of(DEPT, "Faculty Package", VIEW, CREATE, EDIT, UPLOAD));
        put(Role.FACULTY, EXAMINATION, ModulePermission.of(DEPT, "Faculty Package", VIEW, CREATE, EDIT, UPLOAD));
        put(Role.FACULTY, LMS, ModulePermission.of(DEPT, "Faculty Package", VIEW, CREATE, EDIT, UPLOAD, DELETE));
        put(Role.FACULTY, ANALYTICS, ModulePermission.of(DEPT, "Faculty Package", VIEW));
        put(Role.FACULTY, LIBRARY, ModulePermission.of(SELF, "Faculty Package", VIEW));
        put(Role.FACULTY, INFRASTRUCTURE, ModulePermission.of(SELF, "Faculty Package", VIEW, CREATE));
        put(Role.FACULTY, STUDENT_SERVICES, ModulePermission.of(DEPT, "Faculty Package", VIEW, CREATE, EDIT));

        // WARDEN: hostel & campus maintenance management
        put(Role.WARDEN, HOSTEL, ModulePermission.of(ALL, "Warden Package", VIEW, CREATE, EDIT, UPLOAD, DELETE, APPROVE, EXPORT));
        put(Role.WARDEN, INFRASTRUCTURE, ModulePermission.of(ALL, "Warden Package", VIEW, CREATE, EDIT, UPLOAD, APPROVE));
        put(Role.WARDEN, STUDENT_RECORDS, ModulePermission.of(ALL, "Warden Package", VIEW));
        put(Role.WARDEN, STUDENT_SERVICES, ModulePermission.of(ALL, "Warden Package", VIEW, CREATE, EDIT, APPROVE));
        put(Role.WARDEN, ATTENDANCE, ModulePermission.of(ALL, "Warden Package", VIEW));
        put(Role.WARDEN, ANALYTICS, ModulePermission.of(ALL, "Warden Package", VIEW));

        // ADMISSION: student registration, ₹15,000 registration fee capture & University ID issuance
        put(Role.ADMISSION, ADMISSION, ModulePermission.of(ALL, "Admission Package", VIEW, CREATE, EDIT, UPLOAD, APPROVE, EXPORT));
        put(Role.ADMISSION, STUDENT_RECORDS, ModulePermission.of(ALL, "Admission Package", VIEW));
        put(Role.ADMISSION, FEES, ModulePermission.of(ALL, "Admission Package", VIEW, CREATE, EXPORT));
        put(Role.ADMISSION, ANALYTICS, ModulePermission.of(ALL, "Admission Package", VIEW));
    }
}
