package com.nexus.backend.academic;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.*;
import com.nexus.backend.repository.*;
import com.nexus.backend.service.ErpNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ManagedAssignmentControllerTest {
    AssignmentRepository assignments=mock(AssignmentRepository.class);
    LmsSubmissionRepository subs=mock(LmsSubmissionRepository.class);
    CourseSectionRepository sections=mock(CourseSectionRepository.class);
    CourseRegistrationRepository regs=mock(CourseRegistrationRepository.class);
    UserRepository users=mock(UserRepository.class);
    PermissionMatrixService perms=mock(PermissionMatrixService.class);
    ManagedAssignmentController controller=new ManagedAssignmentController(assignments,subs,sections,regs,users,mock(AcademicTermService.class),perms,mock(AuditService.class),mock(EventBusService.class),mock(ErpNotificationService.class));
    UserDetails caller=mock(UserDetails.class);
    User student=User.builder().username("studentA").role(Role.STUDENT).build();
    Assignment assignment=Assignment.builder().id(1L).title("Task").description("Write solution").deadline(LocalDateTime.now().plusHours(5)).semester("2026-27 ODD").courseCode("CS101").sectionCode("A").maxMarks(20.0).status("ACTIVE").build();
    @BeforeEach void fixture(){
        when(caller.getUsername()).thenReturn("studentA");
        when(users.findByUsername("studentA")).thenReturn(Optional.of(student));
        when(perms.hasPermission(student,ErpModule.LMS,PermissionAction.VIEW)).thenReturn(true);
        when(assignments.findAll()).thenReturn(List.of(assignment));
        when(assignments.lockById(1L)).thenReturn(Optional.of(assignment));
        when(assignments.findById(1L)).thenReturn(Optional.of(assignment));
        when(regs.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc("studentA","2026-27 ODD")).thenReturn(List.of(CourseRegistration.builder().studentUsername("studentA").courseCode("CS101").sectionCode("A").status("CONFIRMED").build()));
    }
    @Test void listOnlyReadsStudentOwnSubmissionAndProvidesDeadline(){
        var own=LmsSubmission.builder().id(9L).studentUsername("studentA").assignmentId(1L).status("SUBMITTED").submittedAt(LocalDateTime.now()).submissionText("my work").build();
        when(subs.findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(1L,"studentA")).thenReturn(Optional.of(own));
        var row=controller.list(caller).get(0);
        assertEquals("my work",row.own().submissionText());
        assertTrue(row.submissions().isEmpty());
        assertNotNull(row.deadlineAt());
        assertTrue(row.canSubmit());
        verify(subs,never()).findByAssignmentIdOrderBySubmittedAtDesc(anyLong());
    }
    @Test void unauthorizedSectionCannotReadOrSubmit(){
        when(regs.findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc("studentA","2026-27 ODD")).thenReturn(List.of(CourseRegistration.builder().courseCode("CS101").sectionCode("B").status("CONFIRMED").build()));
        assertTrue(controller.list(caller).isEmpty());
        assertEquals(403,assertThrows(ResponseStatusException.class,()->controller.get(1L,caller)).getStatusCode().value());
        assertEquals(403,assertThrows(ResponseStatusException.class,()->controller.submit(1L,new ManagedAssignmentController.Submit("","answer"),caller)).getStatusCode().value());
        verify(subs,never()).save(any());
    }
    @Test void overdueOrGradedWorkCannotBeResubmitted(){
        assignment.setDeadline(LocalDateTime.now().minusHours(1));
        assertFalse(controller.list(caller).get(0).canSubmit());
        assertEquals(409,assertThrows(ResponseStatusException.class,()->controller.submit(1L,new ManagedAssignmentController.Submit("","answer"),caller)).getStatusCode().value());
        assignment.setDeadline(LocalDateTime.now().plusHours(1));
        when(subs.findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(1L,"studentA")).thenReturn(Optional.of(LmsSubmission.builder().studentUsername("studentA").status("GRADED").score(17.0).build()));
        assertFalse(controller.get(1L,caller).canSubmit());
        assertEquals(409,assertThrows(ResponseStatusException.class,()->controller.submit(1L,new ManagedAssignmentController.Submit("","answer"),caller)).getStatusCode().value());
        verify(subs,never()).save(any());
    }
    @Test void permittedResubmissionPreservesBothFields(){
        var old=LmsSubmission.builder().id(9L).studentUsername("studentA").assignmentId(1L).status("SUBMITTED").submittedAt(LocalDateTime.now()).submissionText("old").build();
        when(subs.findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(1L,"studentA")).thenReturn(Optional.of(old));
        var row=controller.submit(1L,new ManagedAssignmentController.Submit("https://example.test/work","new answer"),caller);
        assertEquals("new answer",row.own().submissionText());
        assertEquals("https://example.test/work",row.own().submissionUrl());
        verify(subs).save(old);
    }
}
