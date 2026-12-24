package com.nexus.backend.workflow;

import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "WorkflowInstances")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkflowInstance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "workflow_type", nullable = false)
    private WorkflowType workflowType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ErpModule module;

    @Column(name = "entity_type", nullable = false)
    private String entityType;

    @Column(name = "entity_id", nullable = false)
    private String entityId;

    @Column(name = "initiator_username", nullable = false)
    private String initiatorUsername;

    @Column(name = "current_step", nullable = false)
    private int currentStep;

    @Column(name = "total_steps", nullable = false)
    private int totalSteps;

    @Enumerated(EnumType.STRING)
    @Column(name = "current_approver_role")
    private Role currentApproverRole;

    @Enumerated(EnumType.STRING)
    @Column(name = "escalation_role")
    private Role escalationRole;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WorkflowStatus status;

    @Column(name = "sla_due_at")
    private LocalDateTime slaDueAt;

    @Builder.Default
    @Column(nullable = false)
    private boolean escalated = false;

    @Column(name = "payload_json", columnDefinition = "TEXT")
    private String payloadJson;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
