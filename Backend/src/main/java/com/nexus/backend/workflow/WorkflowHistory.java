package com.nexus.backend.workflow;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "WorkflowHistory")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkflowHistory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "workflow_instance_id")
    private WorkflowInstance workflowInstance;

    @Column(name = "step_number", nullable = false)
    private int stepNumber;

    @Column(name = "actor_username", nullable = false)
    private String actorUsername;

    @Column(name = "actor_role", nullable = false)
    private String actorRole;

    @Column(nullable = false, length = 32)
    private String decision; // SUBMIT, APPROVE, REJECT, RETURN, ESCALATE

    @Column(length = 1000)
    private String comment;

    @Column(nullable = false)
    private LocalDateTime timestamp;
}
