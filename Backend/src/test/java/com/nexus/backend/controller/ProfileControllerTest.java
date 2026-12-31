package com.nexus.backend.controller;

import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.repository.*;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelGatePassRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProfileControllerTest {

    private ProfileController buildController(
            FacultyRepository facultyRepo,
            StudentRepository studentRepo,
            UserRepository userRepo,
            HostelGatePassRepository gatePassRepo,
            AccessPackageRepository packageRepo,
            CourseRepository courseRepo,
            AccessPackageService packageService,
            DepartmentScopeGuard scopeGuard,
            UserPermissionOverrideRepository overrideRepo,
            UserExtendedProfileRepository extendedRepo,
            DisciplineIssueRepository disciplineRepo,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        return new ProfileController(
                facultyRepo, studentRepo, userRepo, gatePassRepo, packageRepo, courseRepo,
                packageService, scopeGuard, overrideRepo, extendedRepo, disciplineRepo,
                passwordEncoder, auditService
        );
    }

    private UserDetails principal(String username) {
        return org.springframework.security.core.userdetails.User
                .withUsername(username)
                .password("encoded")
                .roles("USER")
                .build();
    }

    @Test
    void studentProfileIncludesHallAllocationExtendedInfoAndDisciplineIssues() {
        FacultyRepository facultyRepo = mock(FacultyRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        HostelGatePassRepository gatePassRepo = mock(HostelGatePassRepository.class);
        AccessPackageRepository packageRepo = mock(AccessPackageRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        AccessPackageService packageService = mock(AccessPackageService.class);
        DepartmentScopeGuard scopeGuard = mock(DepartmentScopeGuard.class);
        UserPermissionOverrideRepository overrideRepo = mock(UserPermissionOverrideRepository.class);
        UserExtendedProfileRepository extendedRepo = mock(UserExtendedProfileRepository.class);
        DisciplineIssueRepository disciplineRepo = mock(DisciplineIssueRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        AuditService auditService = mock(AuditService.class);

        AccessPackage pkg = AccessPackage.builder().id(2L).code("STUDENT_PACKAGE").name("Student Package").targetRole(Role.STUDENT).build();
        User user = User.builder()
                .id(10L)
                .username("26000019999")
                .name("Aarav")
                .email("aarav@klu.edu.in")
                .phone("9876543210")
                .role(Role.STUDENT)
                .department("Computer Science")
                .hostelBlock("Tulip Block")
                .roomNumber("304")
                .accessPackage(pkg)
                .active(true)
                .build();
        Student student = Student.builder()
                .id(5L)
                .institutionalId("26000019999")
                .name("Aarav")
                .branch("Computer Science")
                .admissionYear(2024)
                .cgpa(9.1)
                .feeDue(0.0)
                .attendancePercentage(88)
                .completionPercentage(70)
                .activeCoursesCount(4)
                .user(user)
                .build();
        HostelGatePass pass = HostelGatePass.builder()
                .id(1L)
                .studentUsername("26000019999")
                .hostelBlock("Tulip Block")
                .roomNo("304")
                .reason("Weekend Home")
                .outTime(LocalDateTime.now())
                .expectedReturn(LocalDateTime.now().plusDays(1))
                .status("WARDEN_APPROVED")
                .qrCode("GP-ABCD1234")
                .build();
        UserExtendedProfile ext = UserExtendedProfile.builder()
                .user(user)
                .city("Vijayawada")
                .bloodGroup("O+")
                .fatherName("Rajesh")
                .tenthBoard("CBSE")
                .build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(user));
        when(studentRepo.findByUser(user)).thenReturn(Optional.of(student));
        when(scopeGuard.resolveDataScope(user)).thenReturn(DataScope.SELF);
        when(overrideRepo.existsByUserId(10L)).thenReturn(false);
        when(extendedRepo.findByUserId(10L)).thenReturn(Optional.of(ext));
        when(disciplineRepo.findByUserIdOrderByCreatedAtDesc(10L)).thenReturn(List.of());
        when(gatePassRepo.findTop5ByStudentUsernameOrderByOutTimeDesc("26000019999")).thenReturn(List.of(pass));

        ProfileController controller = buildController(
                facultyRepo, studentRepo, userRepo, gatePassRepo, packageRepo, courseRepo,
                packageService, scopeGuard, overrideRepo, extendedRepo, disciplineRepo, encoder, auditService
        );

        ProfileResponse res = controller.getMyProfile(principal("26000019999"));
        assertEquals("STUDENT", res.role());
        assertEquals("Tulip Block", res.hostelBlock());
        assertEquals("304", res.roomNumber());
        assertEquals("Vijayawada", res.details().city());
        assertEquals("O+", res.details().bloodGroup());
        assertEquals("Rajesh", res.details().fatherName());
        assertFalse(res.suspended());
        assertEquals(Boolean.TRUE, res.hallTicketEligible());
        assertEquals(1, res.recentGatePasses().size());
    }

    @Test
    void wardenProfileAndSuspendedPasswordBlockWork() {
        FacultyRepository facultyRepo = mock(FacultyRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        HostelGatePassRepository gatePassRepo = mock(HostelGatePassRepository.class);
        AccessPackageRepository packageRepo = mock(AccessPackageRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        AccessPackageService packageService = mock(AccessPackageService.class);
        DepartmentScopeGuard scopeGuard = mock(DepartmentScopeGuard.class);
        UserPermissionOverrideRepository overrideRepo = mock(UserPermissionOverrideRepository.class);
        UserExtendedProfileRepository extendedRepo = mock(UserExtendedProfileRepository.class);
        DisciplineIssueRepository disciplineRepo = mock(DisciplineIssueRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        AuditService auditService = mock(AuditService.class);

        AccessPackage wardenPkg = AccessPackage.builder().id(4L).code("WARDEN_PACKAGE").name("Warden Package").targetRole(Role.WARDEN).build();
        User warden = User.builder()
                .id(20L)
                .username("WRD0001")
                .name("Hostel Chief")
                .email("warden@klu.edu.in")
                .password("encoded-old")
                .role(Role.WARDEN)
                .hostelBlock("Tulip Block")
                .accessPackage(wardenPkg)
                .active(true)
                .build();

        when(userRepo.findByUsername("WRD0001")).thenReturn(Optional.of(warden));
        when(scopeGuard.resolveDataScope(warden)).thenReturn(DataScope.ALL);
        when(overrideRepo.existsByUserId(20L)).thenReturn(false);
        when(extendedRepo.findByUserId(20L)).thenReturn(Optional.empty());
        when(disciplineRepo.findByUserIdOrderByCreatedAtDesc(20L)).thenReturn(List.of());
        User resident=User.builder().username("RESIDENT").role(Role.STUDENT).hostelBlock("Tulip Block").build();
        User outsider=User.builder().username("OUTSIDER").role(Role.STUDENT).hostelBlock("Other Block").build();
        when(userRepo.findByRole(Role.STUDENT)).thenReturn(List.of(resident,outsider));
        when(userRepo.findByUsername("RESIDENT")).thenReturn(Optional.of(resident));
        when(userRepo.findByUsername("OUTSIDER")).thenReturn(Optional.of(outsider));
        when(gatePassRepo.findAll()).thenReturn(List.of(
                HostelGatePass.builder().studentUsername("RESIDENT").hostelBlock("Tulip Block").status("REQUESTED").build(),
                HostelGatePass.builder().studentUsername("OUTSIDER").hostelBlock("Other Block").status("REQUESTED").build()));

        ProfileController controller = buildController(
                facultyRepo, studentRepo, userRepo, gatePassRepo, packageRepo, courseRepo,
                packageService, scopeGuard, overrideRepo, extendedRepo, disciplineRepo, encoder, auditService
        );

        ProfileResponse wardenRes = controller.getMyProfile(principal("WRD0001"));
        assertEquals("WARDEN", wardenRes.role());
        assertEquals(1L, wardenRes.pendingHostelPassesCount());

        when(encoder.matches("old123", "encoded-old")).thenReturn(true);
        when(encoder.encode("new123")).thenReturn("encoded-new");
        Map<String, String> ok = controller.changeMyPassword(
                new ProfileController.ChangePasswordRequest("old123", "new123"), principal("WRD0001"));
        assertEquals("Password updated successfully.", ok.get("message"));

        warden.setSuspended(true);
        ResponseStatusException suspendedEx = assertThrows(ResponseStatusException.class, () ->
                controller.changeMyPassword(new ProfileController.ChangePasswordRequest("old123", "new123"), principal("WRD0001")));
        assertEquals(HttpStatus.FORBIDDEN, suspendedEx.getStatusCode());

        var dateSummary = controller.getMyDateSummary(LocalDate.of(2026, 12, 29), principal("WRD0001"));
        assertEquals(LocalDate.of(2026, 12, 29), dateSummary.selectedDate());
        assertEquals("TUE", dateSummary.dayCode());
        assertEquals("2026-27 ODD", dateSummary.resolvedSemester());
        assertFalse(dateSummary.executedChecks().isEmpty());
    }
}
