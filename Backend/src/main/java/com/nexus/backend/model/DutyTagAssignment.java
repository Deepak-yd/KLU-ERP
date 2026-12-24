package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "DutyTagAssignments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DutyTagAssignment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "tag_type", nullable = false)
    private DutyTagType tagType;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "scope_ref")
    private String scopeRef;

    @Column(name = "assigned_by", nullable = false)
    private String assignedBy;

    @Builder.Default
    @Column(nullable = false)
    private boolean active = true;

    public boolean isCurrentlyActive(LocalDate date) {
        if (!active) {
            return false;
        }
        if (date.isBefore(startDate)) {
            return false;
        }
        return endDate == null || !date.isAfter(endDate);
    }
}
