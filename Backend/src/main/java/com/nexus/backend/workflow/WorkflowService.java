package com.nexus.backend.workflow;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.DutyTagAssignment;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class WorkflowService {

    private final WorkflowDefinitionRegistry registry;
    private final WorkflowInstanceRepository instanceRepository;
    private final WorkflowHistoryRepository historyRepository;
    private final DutyTagAssignmentRepository dutyTagRepository;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    public WorkflowService(
            WorkflowDefinitionRegistry registry,
            WorkflowInstanceRepository instanceRepository,
            WorkflowHistoryRepository historyRepository,
            DutyTagAssignmentRepository dutyTagRepository,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.registry = registry;
        this.instanceRepository = instanceRepository;
        this.historyRepository = historyRepository;
        this.dutyTagRepository = dutyTagRepository;
        this.sodService = sodService;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    @Transactional
    public WorkflowInstance startWorkflow(
            WorkflowType type,
            String entityType,
            String entityId,
            User initiator,
            String payloadJson,
            String comment
    ) {
        WorkflowDefinitionRegistry.WorkflowDefinition def = registry.get(type);
        if (def == null || def.steps().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported workflow type: " + type);
        }

        WorkflowDefinitionRegistry.StepDefinition firstStep = def.steps().get(0);
        LocalDateTime now = LocalDateTime.now();

        WorkflowInstance instance = WorkflowInstance.builder()
                .workflowType(type)
                .module(def.module())
                .entityType(entityType)
                .entityId(entityId)
                .initiatorUsername(initiator.getUsername())
                .currentStep(1)
                .totalSteps(def.steps().size())
                .currentApproverRole(firstStep.approverRole())
                .escalationRole(firstStep.escalationRole())
                .status(WorkflowStatus.PENDING)
                .slaDueAt(addWorkingDays(now, firstStep.slaWorkingDays()))
                .escalated(false)
                .payloadJson(payloadJson)
                .createdAt(now)
                .updatedAt(now)
                .build();

        WorkflowInstance saved = instanceRepository.save(instance);

        historyRepository.save(WorkflowHistory.builder()
                .workflowInstance(saved)
                .stepNumber(0)
                .actorUsername(initiator.getUsername())
                .actorRole(initiator.getRole().name())
                .decision("SUBMIT")
                .comment(comment)
                .timestamp(now)
                .build());

        auditService.record(initiator.getUsername(), initiator.getRole().name(), def.module(),
                "WorkflowInstance", String.valueOf(saved.getId()), "START_" + type.name(),
                "INFO", comment, null, WorkflowStatus.PENDING.name());

        return saved;
    }

    @Transactional
    public WorkflowInstance actOnWorkflow(Long instanceId, User actor, String decision, String comment) {
        WorkflowInstance instance = instanceRepository.findById(instanceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Workflow instance not found."));

        if (instance.getStatus() == WorkflowStatus.APPROVED
                || instance.getStatus() == WorkflowStatus.REJECTED
                || instance.getStatus() == WorkflowStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Workflow is already finalized: " + instance.getStatus());
        }

        sodService.assertCreatorNotApprover(instance.getInitiatorUsername(), actor.getUsername(), instance.getWorkflowType().name());

        WorkflowDefinitionRegistry.WorkflowDefinition def = registry.get(instance.getWorkflowType());
        WorkflowDefinitionRegistry.StepDefinition currentDef = def.steps().get(instance.getCurrentStep() - 1);

        boolean matchesRole = actor.getRole() == instance.getCurrentApproverRole()
                || (instance.isEscalated() && actor.getRole() == instance.getEscalationRole());
        boolean matchesTag = currentDef.requiredDutyTag() != null && hasActiveDutyTag(actor, currentDef.requiredDutyTag());

        if (!matchesRole && !matchesTag) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Actor role " + actor.getRole() + " is not authorized for step " + instance.getCurrentStep());
        }

        LocalDateTime now = LocalDateTime.now();
        String normalizedDecision = decision == null ? "" : decision.trim().toUpperCase();

        switch (normalizedDecision) {
            case "APPROVE" -> {
                if (instance.getCurrentStep() < instance.getTotalSteps()) {
                    int nextStepNum = instance.getCurrentStep() + 1;
                    WorkflowDefinitionRegistry.StepDefinition nextDef = def.steps().get(nextStepNum - 1);
                    instance.setCurrentStep(nextStepNum);
                    instance.setCurrentApproverRole(nextDef.approverRole());
                    instance.setEscalationRole(nextDef.escalationRole());
                    instance.setStatus(WorkflowStatus.IN_PROGRESS);
                    instance.setSlaDueAt(addWorkingDays(now, nextDef.slaWorkingDays()));
                    instance.setEscalated(false);
                } else {
                    instance.setStatus(WorkflowStatus.APPROVED);
                    instance.setCurrentApproverRole(null);
                    instance.setSlaDueAt(null);
                    publishCompletionEvent(instance);
                }
            }
            case "REJECT" -> {
                instance.setStatus(WorkflowStatus.REJECTED);
                instance.setCurrentApproverRole(null);
                instance.setSlaDueAt(null);
            }
            case "RETURN" -> {
                instance.setStatus(WorkflowStatus.RETURNED);
                instance.setSlaDueAt(addWorkingDays(now, currentDef.slaWorkingDays()));
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Decision must be APPROVE, REJECT, or RETURN.");
        }

        instance.setUpdatedAt(now);
        WorkflowInstance saved = instanceRepository.save(instance);

        historyRepository.save(WorkflowHistory.builder()
                .workflowInstance(saved)
                .stepNumber(instance.getCurrentStep())
                .actorUsername(actor.getUsername())
                .actorRole(actor.getRole().name())
                .decision(normalizedDecision)
                .comment(comment)
                .timestamp(now)
                .build());

        auditService.record(actor.getUsername(), actor.getRole().name(), instance.getModule(),
                "WorkflowInstance", String.valueOf(saved.getId()), normalizedDecision,
                "INFO", comment, null, saved.getStatus().name());

        return saved;
    }

    @Transactional
    public int escalateOverdueWorkflows() {
        LocalDateTime now = LocalDateTime.now();
        List<WorkflowInstance> overdue = instanceRepository.findByStatusInAndSlaDueAtBeforeAndEscalatedFalse(
                List.of(WorkflowStatus.PENDING, WorkflowStatus.IN_PROGRESS), now
        );
        for (WorkflowInstance wf : overdue) {
            wf.setEscalated(true);
            wf.setStatus(WorkflowStatus.ESCALATED);
            if (wf.getEscalationRole() != null) {
                wf.setCurrentApproverRole(wf.getEscalationRole());
            }
            wf.setUpdatedAt(now);
            instanceRepository.save(wf);

            historyRepository.save(WorkflowHistory.builder()
                    .workflowInstance(wf)
                    .stepNumber(wf.getCurrentStep())
                    .actorUsername("SYSTEM_SLA_WATCHER")
                    .actorRole("SYSTEM")
                    .decision("ESCALATE")
                    .comment("SLA missed; escalated to " + wf.getEscalationRole())
                    .timestamp(now)
                    .build());

            auditService.record("SYSTEM_SLA_WATCHER", "SYSTEM", wf.getModule(),
                    "WorkflowInstance", String.valueOf(wf.getId()), "SLA_ESCALATION",
                    "WARNING", "Escalated to " + wf.getEscalationRole(), null, WorkflowStatus.ESCALATED.name());
        }
        return overdue.size();
    }

    private void publishCompletionEvent(WorkflowInstance instance) {
        DomainEventType eventType = switch (instance.getWorkflowType()) {
            case W1_ADMISSION -> DomainEventType.ADMISSION_CONFIRMED;
            case W2_SEMESTER_REGISTRATION -> DomainEventType.SEMESTER_REGISTRATION_APPROVED;
            case W4_INTERNAL_MARKS_RESULT -> DomainEventType.RESULT_PUBLISHED;
            case W7_STAFF_LEAVE -> DomainEventType.LEAVE_APPROVED;
            case W9_PAYROLL -> DomainEventType.PAYROLL_APPROVED;
            case W10_PURCHASE -> DomainEventType.PROCUREMENT_GRN_ACCEPTED;
            case W12_HOSTEL_GATE_PASS -> DomainEventType.HOSTEL_GATE_PASS_APPROVED;
            case W14_RESEARCH_PROJECT -> DomainEventType.RESEARCH_GRANT_SANCTIONED;
            default -> DomainEventType.MODULE_DATA_FINALISED;
        };
        eventBusService.publish(
                eventType,
                instance.getModule(),
                "SUBSCRIBERS",
                "WF-" + instance.getId(),
                instance.getPayloadJson()
        );
    }

    private boolean hasActiveDutyTag(User user, com.nexus.backend.model.DutyTagType tagType) {
        if (user.getId() == null) {
            return false;
        }
        LocalDate today = LocalDate.now();
        return dutyTagRepository.findByUserIdAndActiveTrue(user.getId()).stream()
                .anyMatch(tag -> tag.isCurrentlyActive(today) && tag.getTagType() == tagType);
    }

    private LocalDateTime addWorkingDays(LocalDateTime start, int workingDays) {
        LocalDateTime result = start;
        int added = 0;
        while (added < Math.max(1, workingDays)) {
            result = result.plusDays(1);
            DayOfWeek dow = result.getDayOfWeek();
            if (dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY) {
                added++;
            }
        }
        return result;
    }
}
