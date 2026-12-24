package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "discipline_issues")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DisciplineIssue {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 64)
    @Builder.Default
    private String category = "CONDUCT";

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String severity = "MEDIUM";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "action_taken", length = 255)
    private String actionTaken;

    @Builder.Default
    @Column(name = "triggers_suspension", nullable = false)
    private boolean triggersSuspension = false;

    @Column(name = "suspended_until")
    private LocalDateTime suspendedUntil;

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String status = "OPEN";

    @Column(name = "issued_by", length = 128)
    private String issuedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;
}
