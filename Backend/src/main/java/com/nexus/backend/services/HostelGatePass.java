package com.nexus.backend.services;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "HostelGatePasses")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HostelGatePass {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(name = "hostel_block", nullable = false)
    private String hostelBlock;

    @Column(name = "room_no", nullable = false)
    private String roomNo;

    @Column(length = 500)
    private String reason;

    @Column(name = "out_time", nullable = false)
    private LocalDateTime outTime;

    @Column(name = "expected_return", nullable = false)
    private LocalDateTime expectedReturn;

    @Column(nullable = false)
    private String status; // REQUESTED, PARENT_APPROVED, WARDEN_APPROVED, EXITED, RETURNED, REJECTED

    @Column(name = "parent_approved_by")
    private String parentApprovedBy;

    @Column(name = "warden_approved_by")
    private String wardenApprovedBy;

    @Column(name = "qr_code")
    private String qrCode;
}
