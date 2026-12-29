package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Stores single-use student onboarding verification codes scoped strictly
 * to a pre-assigned University Register ID (User + Student).
 */
@Entity
@Table(name = "student_onboarding_tokens", indexes = {
        @Index(name = "idx_onboarding_university_id", columnList = "university_id"),
        @Index(name = "idx_onboarding_code_hash", columnList = "code_hash")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentOnboardingToken {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "university_id", nullable = false, length = 64)
    private String universityId;

    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    @Column(name = "code_hint", length = 24)
    private String codeHint;

    @Column(name = "issued_by", length = 64)
    private String issuedBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    public boolean isUsableAt(Instant now) {
        return usedAt == null && expiresAt != null && expiresAt.isAfter(now);
    }
}
