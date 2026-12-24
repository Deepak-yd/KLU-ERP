package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "PeriodLocks",
    uniqueConstraints = @UniqueConstraint(columnNames = {"module", "period_key"})
)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PeriodLock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ErpModule module;

    @Column(name = "period_key", nullable = false, length = 64)
    private String periodKey;

    @Builder.Default
    @Column(nullable = false)
    private boolean locked = true;

    @Column(name = "locked_by", nullable = false)
    private String lockedBy;

    @Column(name = "locked_at", nullable = false)
    private LocalDateTime lockedAt;

    @Column(name = "reopen_approved_by_1")
    private String reopenApprovedBy1;

    @Column(name = "reopen_approved_by_2")
    private String reopenApprovedBy2;

    @Column(name = "reopened_at")
    private LocalDateTime reopenedAt;
}
