package com.nexus.backend.workflow;

import com.nexus.backend.events.DomainEventOutbox;
import com.nexus.backend.events.DomainEventOutboxRepository;
import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.events.EventOutboxStatus;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkflowAndEventBusTest {

    @Test
    void workflowMultiStepApprovalPublishesDomainEventAndBlocksSelfApproval() {
        WorkflowDefinitionRegistry registry = new WorkflowDefinitionRegistry();
        WorkflowInstanceRepository instanceRepo = mock(WorkflowInstanceRepository.class);
        WorkflowHistoryRepository historyRepo = mock(WorkflowHistoryRepository.class);
        DutyTagAssignmentRepository tagRepo = mock(DutyTagAssignmentRepository.class);
        SegregationOfDutyService sodService = new SegregationOfDutyService(mock(com.nexus.backend.repository.PeriodLockRepository.class));
        AuditService auditService = mock(AuditService.class);
        EventBusService eventBusService = mock(EventBusService.class);

        when(instanceRepo.save(any(WorkflowInstance.class))).thenAnswer(inv -> {
            WorkflowInstance wf = inv.getArgument(0);
            if (wf.getId() == null) wf.setId(101L);
            return wf;
        });

        WorkflowService service = new WorkflowService(
                registry, instanceRepo, historyRepo, tagRepo, sodService, auditService, eventBusService
        );

        User student = User.builder().id(1L).username("26000010001").role(Role.STUDENT).build();
        User faculty = User.builder().id(2L).username("FAC010001").role(Role.FACULTY).build();
        User admin = User.builder().id(3L).username("admin").role(Role.ADMIN).build();

        WorkflowInstance wf = service.startWorkflow(
                WorkflowType.W2_SEMESTER_REGISTRATION, "CourseRegistration", "REG-1", student, "{}", "Registration"
        );
        assertEquals(WorkflowStatus.PENDING, wf.getStatus());
        assertEquals(Role.FACULTY, wf.getCurrentApproverRole());

        when(instanceRepo.findById(101L)).thenReturn(Optional.of(wf));

        ResponseStatusException selfAct = assertThrows(ResponseStatusException.class,
                () -> service.actOnWorkflow(101L, student, "APPROVE", "Self"));
        assertEquals(HttpStatus.FORBIDDEN, selfAct.getStatusCode());

        WorkflowInstance afterStep1 = service.actOnWorkflow(101L, faculty, "APPROVE", "Reviewed");
        assertEquals(WorkflowStatus.IN_PROGRESS, afterStep1.getStatus());
        assertEquals(Role.ADMIN, afterStep1.getCurrentApproverRole());

        WorkflowInstance afterStep2 = service.actOnWorkflow(101L, admin, "APPROVE", "Confirmed");
        assertEquals(WorkflowStatus.APPROVED, afterStep2.getStatus());
        verify(eventBusService).publish(eq(DomainEventType.SEMESTER_REGISTRATION_APPROVED), eq(ErpModule.STUDENT_RECORDS), any(), eq("WF-101"), any());
    }

    @Test
    void overdueWorkflowsEscalateToAdmin() {
        WorkflowDefinitionRegistry registry = new WorkflowDefinitionRegistry();
        WorkflowInstanceRepository instanceRepo = mock(WorkflowInstanceRepository.class);
        WorkflowHistoryRepository historyRepo = mock(WorkflowHistoryRepository.class);
        WorkflowService service = new WorkflowService(
                registry, instanceRepo, historyRepo, mock(DutyTagAssignmentRepository.class),
                mock(SegregationOfDutyService.class), mock(AuditService.class), mock(EventBusService.class)
        );

        WorkflowInstance overdue = WorkflowInstance.builder()
                .id(55L)
                .workflowType(WorkflowType.W12_HOSTEL_GATE_PASS)
                .module(ErpModule.HOSTEL)
                .entityType("GatePass")
                .entityId("GP-55")
                .initiatorUsername("26000010001")
                .currentStep(1)
                .totalSteps(1)
                .currentApproverRole(Role.WARDEN)
                .escalationRole(Role.ADMIN)
                .status(WorkflowStatus.PENDING)
                .slaDueAt(LocalDateTime.now().minusHours(2))
                .escalated(false)
                .build();

        when(instanceRepo.findByStatusInAndSlaDueAtBeforeAndEscalatedFalse(any(), any())).thenReturn(List.of(overdue));

        int count = service.escalateOverdueWorkflows();
        assertEquals(1, count);
        assertTrue(overdue.isEscalated());
        assertEquals(WorkflowStatus.ESCALATED, overdue.getStatus());
        assertEquals(Role.ADMIN, overdue.getCurrentApproverRole());
    }

    @Test
    void eventBusMovesFailedEventsToDeadLetterAfterMaxRetries() {
        DomainEventOutboxRepository outboxRepo = mock(DomainEventOutboxRepository.class);
        ApplicationEventPublisher publisher = mock(ApplicationEventPublisher.class);
        doThrow(new RuntimeException("Downstream unavailable")).when(publisher).publishEvent(any(Object.class));
        when(outboxRepo.save(any(DomainEventOutbox.class))).thenAnswer(inv -> inv.getArgument(0));

        EventBusService bus = new EventBusService(outboxRepo, publisher);
        DomainEventOutbox entry = bus.publish(
                DomainEventType.RESULT_PUBLISHED, ErpModule.EXAMINATION, "STUDENT_RECORDS", "RES-1", "{}"
        );
        assertEquals(EventOutboxStatus.FAILED_RETRY, entry.getStatus());
        assertEquals(1, entry.getRetryCount());

        entry.setRetryCount(2);
        when(outboxRepo.findById(1L)).thenReturn(Optional.of(entry));
        DomainEventOutbox dead = bus.retryDeadLetter(1L);
        assertEquals(EventOutboxStatus.DEAD_LETTER, dead.getStatus());
    }
}
