package com.nexus.backend.finance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "FeeLedgers")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeeLedger {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private String studentId;

    @Column(name = "fee_head", nullable = false)
    private String feeHead; // TUITION, HOSTEL, TRANSPORT, EXAM, FINE

    @Column(length = 64)
    private String semester;

    @Column(nullable = false)
    private Double amount;

    @Builder.Default
    @Column(name = "paid_amount", nullable = false)
    private Double paidAmount = 0.0;

    @Column(nullable = false)
    private String status; // DUE, PARTIAL, PAID, WAIVED

    @Column(name = "receipt_no")
    private String receiptNo;

    @Column(name = "collected_by")
    private String collectedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
