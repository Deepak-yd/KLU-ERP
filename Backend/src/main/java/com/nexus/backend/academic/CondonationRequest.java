package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "CondonationRequests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CondonationRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(name = "course_code", nullable = false)
    private String courseCode;

    @Column(name = "attendance_pct", nullable = false)
    private Double attendancePct;

    @Column(length = 1000)
    private String reason;

    @Column(name = "proof_url")
    private String proofUrl;

    @Column(nullable = false)
    private String status; // PENDING, COORDINATOR_APPROVED, HOD_APPROVED, REJECTED

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
