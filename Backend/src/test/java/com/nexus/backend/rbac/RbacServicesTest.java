package com.nexus.backend.rbac;

import com.nexus.backend.model.*;
import com.nexus.backend.repository.AccessPackageRepository;
import com.nexus.backend.repository.ApprovalDelegationRepository;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import com.nexus.backend.repository.PeriodLockRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RbacServicesTest {

    @Test
    void adminHasFullPermissionsIncludingApproveAndUserConfig() {
        DutyTagAssignmentRepository tagRepo = mock(DutyTagAssignmentRepository.class);
        ApprovalDelegationRepository delRepo = mock(ApprovalDelegationRepository.class);
        PermissionMatrixService service = new PermissionMatrixService(tagRepo, delRepo);

        User admin = User.builder().id(1L).username("admin").role(Role.ADMIN).active(true).build();
        when(tagRepo.findByUserIdAndActiveTrue(1L)).thenReturn(List.of());
        when(delRepo.findByDelegateIdAndActiveTrue(1L)).thenReturn(List.of());

        assertTrue(service.hasPermission(admin, ErpModule.USER_CONFIG, PermissionAction.CREATE));
        assertTrue(service.hasPermission(admin, ErpModule.USER_CONFIG, PermissionAction.DELETE));
        assertTrue(service.hasPermission(admin, ErpModule.HOSTEL, PermissionAction.APPROVE));
        assertTrue(service.hasPermission(admin, ErpModule.EXAMINATION, PermissionAction.UPLOAD));
    }

    @Test
    void studentPackageIsViewOnlyForAcademicsAndFacultyPackageAllowsEditAndUpload() {
        DutyTagAssignmentRepository tagRepo = mock(DutyTagAssignmentRepository.class);
        ApprovalDelegationRepository delRepo = mock(ApprovalDelegationRepository.class);
        PermissionMatrixService service = new PermissionMatrixService(tagRepo, delRepo);

        User student = User.builder().id(2L).username("26000010001").role(Role.STUDENT).active(true).build();
        User faculty = User.builder().id(3L).username("FAC010001").role(Role.FACULTY).active(true).build();
        User warden = User.builder().id(4L).username("WRD0001").role(Role.WARDEN).active(true).build();
        User admission = User.builder().id(5L).username("ADM0001").role(Role.ADMISSION).active(true).build();

        // Student: view-only on academics
        assertTrue(service.hasPermission(student, ErpModule.LMS, PermissionAction.VIEW));
        assertFalse(service.hasPermission(student, ErpModule.LMS, PermissionAction.EDIT));
        assertFalse(service.hasPermission(student, ErpModule.LMS, PermissionAction.UPLOAD));
        assertTrue(service.hasPermission(student, ErpModule.EXAMINATION, PermissionAction.VIEW));
        assertFalse(service.hasPermission(student, ErpModule.EXAMINATION, PermissionAction.EDIT));
        assertTrue(service.hasPermission(student, ErpModule.HOSTEL, PermissionAction.CREATE));
        assertFalse(service.hasPermission(student, ErpModule.HOSTEL, PermissionAction.APPROVE));

        // Faculty: view, edit, and upload on academic modules
        assertTrue(service.hasPermission(faculty, ErpModule.LMS, PermissionAction.UPLOAD));
        assertTrue(service.hasPermission(faculty, ErpModule.LMS, PermissionAction.EDIT));
        assertTrue(service.hasPermission(faculty, ErpModule.EXAMINATION, PermissionAction.UPLOAD));
        assertTrue(service.hasPermission(faculty, ErpModule.ATTENDANCE, PermissionAction.CREATE));
        assertFalse(service.hasPermission(faculty, ErpModule.USER_CONFIG, PermissionAction.DELETE));

        // Warden: hostel management + approve
        assertTrue(service.hasPermission(warden, ErpModule.HOSTEL, PermissionAction.APPROVE));
        assertTrue(service.hasPermission(warden, ErpModule.HOSTEL, PermissionAction.DELETE));
        assertFalse(service.hasPermission(warden, ErpModule.EXAMINATION, PermissionAction.EDIT));

        // Admission: admission registration + fees + student records view
        assertTrue(service.hasPermission(admission, ErpModule.ADMISSION, PermissionAction.CREATE));
        assertTrue(service.hasPermission(admission, ErpModule.ADMISSION, PermissionAction.APPROVE));
        assertTrue(service.hasPermission(admission, ErpModule.STUDENT_RECORDS, PermissionAction.VIEW));
        assertTrue(service.hasPermission(admission, ErpModule.FEES, PermissionAction.CREATE));
        assertFalse(service.hasPermission(admission, ErpModule.USER_CONFIG, PermissionAction.DELETE));
    }

    @Test
    void perUserOverrideCanGrantOrRevokePermissionsOverPackage() {
        DutyTagAssignmentRepository tagRepo = mock(DutyTagAssignmentRepository.class);
        ApprovalDelegationRepository delRepo = mock(ApprovalDelegationRepository.class);
        AccessPackageRepository pkgRepo = mock(AccessPackageRepository.class);
        UserPermissionOverrideRepository ovRepo = mock(UserPermissionOverrideRepository.class);
        PermissionMatrixService service = new PermissionMatrixService(tagRepo, delRepo, pkgRepo, ovRepo);

        User student = User.builder().id(9L).username("26000010009").role(Role.STUDENT).active(true).build();
        AccessPackage pkg = AccessPackage.builder()
                .id(1L).code("STUDENT_PACKAGE").name("Student Package").targetRole(Role.STUDENT).systemDefault(true)
                .permissions(List.of(
                        AccessPackagePermission.builder()
                                .module(ErpModule.LMS).dataScope(DataScope.SELF).canView(true).build(),
                        AccessPackagePermission.builder()
                                .module(ErpModule.HOSTEL).dataScope(DataScope.SELF).canView(true).canCreate(true).build()
                )).build();
        student.setAccessPackage(pkg);

        // Revoke HOSTEL and grant LMS upload to this specific student
        when(ovRepo.findByUserId(9L)).thenReturn(List.of(
                UserPermissionOverride.builder()
                        .user(student).module(ErpModule.HOSTEL).dataScope(DataScope.SELF).build(),
                UserPermissionOverride.builder()
                        .user(student).module(ErpModule.LMS).dataScope(DataScope.SELF).canView(true).canUpload(true).build()
        ));

        assertFalse(service.hasPermission(student, ErpModule.HOSTEL, PermissionAction.VIEW));
        assertTrue(service.hasPermission(student, ErpModule.LMS, PermissionAction.UPLOAD));
    }

    @Test
    void segregationAndPeriodLockChecksWorkForFourRoles() {
        PeriodLockRepository lockRepo = mock(PeriodLockRepository.class);
        SegregationOfDutyService sod = new SegregationOfDutyService(lockRepo);

        User admin = User.builder().id(1L).username("admin").role(Role.ADMIN).build();
        User student = User.builder().id(2L).username("stu1").role(Role.STUDENT).build();
        assertDoesNotThrow(() -> sod.assertRoleAssignmentAllowed(admin, student, Role.FACULTY, null));
        assertThrows(ResponseStatusException.class,
                () -> sod.assertRoleAssignmentAllowed(student, student, Role.ADMIN, null));

        PeriodLock locked = PeriodLock.builder()
                .id(1L).module(ErpModule.EXAMINATION).periodKey("2026-12").locked(true)
                .lockedBy("admin").lockedAt(LocalDateTime.now()).build();
        when(lockRepo.findByModuleAndPeriodKey(ErpModule.EXAMINATION, "2026-12")).thenReturn(Optional.of(locked));
        when(lockRepo.save(any(PeriodLock.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseStatusException lockedEx = assertThrows(ResponseStatusException.class,
                () -> sod.assertPeriodOpen(ErpModule.EXAMINATION, "2026-12"));
        assertEquals(HttpStatus.LOCKED, lockedEx.getStatusCode());

        PeriodLock reopened = sod.reopenPeriod(ErpModule.EXAMINATION, "2026-12", "admin", "admin2");
        assertFalse(reopened.isLocked());
    }

    @Test
    void departmentScopeGuardEnforcesFourRoleScopes() {
        DepartmentScopeGuard guard = new DepartmentScopeGuard();
        User facultyCse = User.builder().id(10L).username("FAC010001").role(Role.FACULTY).department("Computer Science").build();
        User admin = User.builder().id(11L).username("admin").role(Role.ADMIN).department("ADMIN").build();
        User warden = User.builder().id(12L).username("WRD0001").role(Role.WARDEN).department("HOSTEL").build();
        User student = User.builder().id(13L).username("26000010001").role(Role.STUDENT).department("Computer Science").build();

        assertEquals(DataScope.DEPT, guard.resolveDataScope(facultyCse));
        assertEquals("Computer Science", guard.resolveEffectiveDepartment(facultyCse, null));
        assertThrows(ResponseStatusException.class,
                () -> guard.resolveEffectiveDepartment(facultyCse, "Mechanical"));

        assertEquals(DataScope.ALL, guard.resolveDataScope(admin));
        assertEquals(DataScope.ALL, guard.resolveDataScope(warden));
        assertEquals(DataScope.SELF, guard.resolveDataScope(student));
    }

    @Test
    void suspendedUserIsRestrictedToViewOnlyAcrossAllAllowedModules() {
        DutyTagAssignmentRepository tagRepo = mock(DutyTagAssignmentRepository.class);
        ApprovalDelegationRepository delRepo = mock(ApprovalDelegationRepository.class);
        PermissionMatrixService service = new PermissionMatrixService(tagRepo, delRepo);

        User suspendedFaculty = User.builder()
                .id(55L)
                .username("FAC010099")
                .role(Role.FACULTY)
                .active(true)
                .suspended(true)
                .suspensionReason("Disciplinary review")
                .build();
        when(tagRepo.findByUserIdAndActiveTrue(55L)).thenReturn(List.of());
        when(delRepo.findByDelegateIdAndActiveTrue(55L)).thenReturn(List.of());

        assertTrue(service.hasPermission(suspendedFaculty, ErpModule.LMS, PermissionAction.VIEW));
        assertFalse(service.hasPermission(suspendedFaculty, ErpModule.LMS, PermissionAction.EDIT));
        assertFalse(service.hasPermission(suspendedFaculty, ErpModule.LMS, PermissionAction.UPLOAD));
        assertFalse(service.hasPermission(suspendedFaculty, ErpModule.EXAMINATION, PermissionAction.CREATE));
    }
}
