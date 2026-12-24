package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "ApprovalDelegations")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApprovalDelegation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "delegator_id")
    private User delegator;

    @ManyToOne(optional = false)
    @JoinColumn(name = "delegate_id")
    private User delegate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ErpModule module;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(length = 500)
    private String reason;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    public boolean isCurrentlyActive(LocalDate date) {
        return active && !date.isBefore(startDate) && !date.isAfter(endDate);
    }
}
