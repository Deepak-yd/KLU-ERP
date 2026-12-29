package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Faculty/Admin per-student, per-semester fee verification clearance that opens
 * self-service semester course registration after fee dues are cleared, and tracks
 * when the student saves/locks registration in the ERP.
 */
@Entity
@Table(name = "semester_registration_access", uniqueConstraints = {
        @UniqueConstraint(name = "uk_sem_reg_access_student_sem", columnNames = {"student_username", "semester"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SemesterRegistrationAccess {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_username", nullable = false, length = 64)
    private String studentUsername;

    @Column(nullable = false, length = 64)
    private String semester;

    @Builder.Default
    @Column(name = "access_granted", nullable = false, columnDefinition = "BOOLEAN NOT NULL DEFAULT FALSE")
    private boolean accessGranted = false;

    @Builder.Default
    @Column(name = "registration_saved", nullable = false, columnDefinition = "BOOLEAN NOT NULL DEFAULT FALSE")
    private boolean registrationSaved = false;

    @Column(name = "saved_at")
    private LocalDateTime savedAt;

    @Column(name = "granted_by", length = 64)
    private String grantedBy;

    @Column(name = "fee_due_at_grant")
    private Double feeDueAtGrant;

    @Column(length = 300)
    private String remarks;

    @Column(name = "granted_at")
    private LocalDateTime grantedAt;

    @Column(name = "revoked_by", length = 64)
    private String revokedBy;

    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;
}
