package com.nexus.backend.academic;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import java.time.LocalDateTime;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RegistrationTermReadinessTest {
    private final String code="2026-27 EVEN";
    private final User user=User.builder().username("synthetic-student").role(Role.STUDENT).active(true).build();
    private final Student student=Student.builder().institutionalId("synthetic-student").user(user).feeDue(0.0).build();
    private final AcademicTermService terms=mock(AcademicTermService.class);
    private final FeeLedgerRepository fees=mock(FeeLedgerRepository.class);
    private final SemesterRegistrationAccessRepository access=mock(SemesterRegistrationAccessRepository.class);
    private final CourseRegistrationRepository registrations=mock(CourseRegistrationRepository.class);
    private SemesterCourseRegistrationService service;

    @BeforeEach void setup(){
        StudentRepository students=mock(StudentRepository.class);
        when(students.findByUser(user)).thenReturn(Optional.of(student));
        when(fees.findByStudentIdOrderByCreatedAtDesc(user.getUsername())).thenReturn(List.of());
        when(access.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(anyString(),anyString())).thenReturn(Optional.empty());
        when(registrations.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(anyString(),anyString())).thenReturn(List.of());
        service=new SemesterCourseRegistrationService(mock(SemesterCourseOfferingRepository.class),access,registrations,fees,students,mock(SubjectRepository.class),mock(TimeSlotRepository.class),mock(UserRepository.class),mock(AuditService.class),mock(EventBusService.class));
        ReflectionTestUtils.setField(service,"termService",terms);
    }

    @Test void missingTermNeverClaimsClearanceOrGrantsAccess(){
        when(terms.list()).thenReturn(List.of());
        var ws=service.getStudentWorkspace(user,"","");
        assertEquals("",ws.semester());
        assertFalse(ws.termConfigured()); assertFalse(ws.feeDemandGenerated()); assertFalse(ws.registrationWindowOpen());
        assertFalse(ws.feesCleared()); assertFalse(ws.canModify()); assertFalse(ws.canSave());
        assertTrue(ws.offerings().isEmpty()); assertEquals(0.0,ws.outstandingFeeDue());
        verify(access,never()).findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(anyString(),anyString());
        verify(terms,never()).registrationOpen(anyString());
    }

    @Test void staleRequestedTermResolvesOnlyAConfiguredTermAndNeedsDemand(){
        LocalDateTime now=LocalDateTime.now();
        var term=AcademicTerm.builder().code(code).startsAt(now).endsAt(now.plusMonths(4))
            .registrationStartsAt(now.minusDays(2)).registrationEndsAt(now.plusDays(2)).maxCredits(24).state(AcademicTerm.State.REGISTRATION_OPEN).build();
        when(terms.list()).thenReturn(List.of(term));
        when(terms.registrationOpen(code)).thenReturn(true);
        var ws=service.getStudentWorkspace(user,"2099-00 EVEN","");
        assertEquals(code,ws.semester()); assertTrue(ws.termConfigured());assertTrue(ws.registrationWindowOpen());
        assertFalse(ws.feeDemandGenerated());assertFalse(ws.feesCleared());assertFalse(ws.canModify());
        assertTrue(ws.lockReasons().stream().anyMatch(x->x.contains("fee demand")));
    }

    @Test void zeroDemandClearedButAdvisorGateRemains(){
        LocalDateTime now=LocalDateTime.now();
        var term=AcademicTerm.builder().code(code).startsAt(now).endsAt(now.plusMonths(4))
            .registrationStartsAt(now.minusDays(2)).registrationEndsAt(now.plusDays(2)).maxCredits(24).state(AcademicTerm.State.REGISTRATION_OPEN).build();
        when(terms.list()).thenReturn(List.of(term));when(terms.registrationOpen(code)).thenReturn(true);
        when(fees.findByStudentIdOrderByCreatedAtDesc(user.getUsername())).thenReturn(List.of(FeeLedger.builder().studentId(user.getUsername()).semester(code).amount(0.0).paidAmount(0.0).build()));
        var ws=service.getStudentWorkspace(user,code,"");
        assertTrue(ws.termConfigured());assertTrue(ws.feeDemandGenerated());assertTrue(ws.feesCleared());assertFalse(ws.accessGranted());assertFalse(ws.canModify());
    }
}
