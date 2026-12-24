package com.nexus.backend.controller;

import com.nexus.backend.events.DomainEventOutbox;
import com.nexus.backend.events.DomainEventOutboxRepository;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.workflow.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/workflows")
@CrossOrigin(origins = "*")
public class WorkflowController {

    private final WorkflowDefinitionRegistry registry;
    private final WorkflowService workflowService;
    private final WorkflowInstanceRepository instanceRepository;
    private final WorkflowHistoryRepository historyRepository;
    private final DomainEventOutboxRepository outboxRepository;
    private final EventBusService eventBusService;
    private final UserRepository userRepository;

    public WorkflowController(
            WorkflowDefinitionRegistry registry,
            WorkflowService workflowService,
            WorkflowInstanceRepository instanceRepository,
            WorkflowHistoryRepository historyRepository,
            DomainEventOutboxRepository outboxRepository,
            EventBusService eventBusService,
            UserRepository userRepository
    ) {
        this.registry = registry;
        this.workflowService = workflowService;
        this.instanceRepository = instanceRepository;
        this.historyRepository = historyRepository;
        this.outboxRepository = outboxRepository;
        this.eventBusService = eventBusService;
        this.userRepository = userRepository;
    }

    @GetMapping("/definitions")
    @PreAuthorize("isAuthenticated()")
    public List<WorkflowDefinitionRegistry.WorkflowDefinition> getDefinitions() {
        return registry.getAll();
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public MyWorkflowsResponse getMyWorkflows(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        List<WorkflowInstance> initiated = instanceRepository.findByInitiatorUsernameOrderByUpdatedAtDesc(user.getUsername());
        List<WorkflowInstance> assigned = instanceRepository.findByCurrentApproverRoleAndStatusInOrderByUpdatedAtDesc(
                user.getRole(),
                List.of(WorkflowStatus.PENDING, WorkflowStatus.IN_PROGRESS, WorkflowStatus.ESCALATED)
        );
        return new MyWorkflowsResponse(initiated, assigned);
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("isAuthenticated()")
    public List<WorkflowHistory> getHistory(@PathVariable Long id) {
        return historyRepository.findByWorkflowInstanceIdOrderByTimestampAsc(id);
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public WorkflowInstance startWorkflow(
            @RequestBody StartWorkflowRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User initiator = getCurrentUser(userDetails);
        return workflowService.startWorkflow(
                request.workflowType(),
                request.entityType(),
                request.entityId(),
                initiator,
                request.payloadJson(),
                request.comment()
        );
    }

    @PostMapping("/{id}/act")
    @PreAuthorize("isAuthenticated()")
    public WorkflowInstance actOnWorkflow(
            @PathVariable Long id,
            @RequestBody WorkflowActionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return workflowService.actOnWorkflow(id, actor, request.decision(), request.comment());
    }

    @PostMapping("/escalate-overdue")
    @PreAuthorize("hasRole('ADMIN')")
    public EscalationSweepResponse triggerEscalations() {
        int escalatedCount = workflowService.escalateOverdueWorkflows();
        return new EscalationSweepResponse(escalatedCount);
    }

    @GetMapping("/events/outbox")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DomainEventOutbox> getEventOutbox() {
        return outboxRepository.findTop50ByOrderByCreatedAtDesc();
    }

    @PostMapping("/events/{id}/retry")
    @PreAuthorize("hasRole('ADMIN')")
    public DomainEventOutbox retryEvent(@PathVariable Long id) {
        return eventBusService.retryDeadLetter(id);
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record StartWorkflowRequest(
            WorkflowType workflowType,
            String entityType,
            String entityId,
            String payloadJson,
            String comment
    ) {}

    public record WorkflowActionRequest(String decision, String comment) {}
    public record MyWorkflowsResponse(List<WorkflowInstance> initiated, List<WorkflowInstance> assignedToMyRole) {}
    public record EscalationSweepResponse(int escalatedCount) {}
}
