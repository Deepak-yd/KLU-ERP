package com.nexus.backend.finance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "FeeWaiverRequests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeeWaiverRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private String studentId;

    @Column(name = "ledger_id", nullable = false)
    private Long ledgerId;

    @Column(name = "waiver_amount", nullable = false)
    private Double waiverAmount;

    @Column(length = 500)
    private String reason;

    @Column(nullable = false)
    private String status; // PENDING, APPROVED, REJECTED

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
