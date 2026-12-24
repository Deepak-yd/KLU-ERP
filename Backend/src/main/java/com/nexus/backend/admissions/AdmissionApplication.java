package com.nexus.backend.admissions;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "AdmissionApplications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdmissionApplication {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "applicant_name", nullable = false)
    private String applicantName;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String department;

    @Column(name = "admission_year", nullable = false)
    private Integer admissionYear;

    @Column(name = "entrance_score")
    private Double entranceScore;

    @Column(name = "merit_rank")
    private Integer meritRank;

    @Column(name = "quota_category")
    private String quotaCategory;

    @Column(nullable = false)
    private String status; // APPLIED, DOCS_VERIFIED, MERIT_APPROVED, FEE_PAID, ENROLLED, REJECTED

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "enrolled_student_id")
    private String enrolledStudentId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
