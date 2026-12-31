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

    @Column(length = 40)
    private String phone;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String department;

    @Column(name = "admission_year", nullable = false)
    private Integer admissionYear;

    @Column(name = "admission_type", length = 32)
    private String admissionType; // JEE, 12TH, ENTRANCE_TEST, MANAGEMENT

    @Column(name = "tenth_marks", length = 40)
    private String tenthMarks;

    @Column(name = "twelfth_marks", length = 40)
    private String twelfthMarks;

    @Column(name = "entrance_score")
    private Double entranceScore;

    @Column(name = "marksheet_original_name")
    private String marksheetOriginalName;

    @Column(name = "marksheet_stored_name")
    private String marksheetStoredName;

    @Column(name = "marksheet_content_type", length = 128)
    private String marksheetContentType;

    @Column(name = "aadhaar_original_name")
    private String aadhaarOriginalName;

    @Column(name = "aadhaar_stored_name")
    private String aadhaarStoredName;

    @Column(name = "aadhaar_content_type", length = 128)
    private String aadhaarContentType;

    @Column(name = "merit_rank")
    private Integer meritRank;

    @Column(name = "quota_category")
    private String quotaCategory;

    @Column(name = "registration_fee_amount")
    private Double registrationFeeAmount;

    @Column(name = "payment_status", length = 32)
    private String paymentStatus; // PENDING, PAID, FAILED

    @Column(name = "razorpay_order_id", length = 64)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", length = 64)
    private String razorpayPaymentId;

    @Column(name = "receipt_no", length = 64)
    private String receiptNo;

    @Column(nullable = false)
    private String status; // PAYMENT_PENDING, APPLIED, DOCS_VERIFIED, MERIT_APPROVED, FEE_PAID, ENROLLED, REJECTED

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(name = "registered_by", length = 64)
    private String registeredBy;

    @Column(name = "enrolled_student_id")
    private String enrolledStudentId;

    @Builder.Default
    @Column(name = "onboarding_completed", nullable = false, columnDefinition = "BOOLEAN NOT NULL DEFAULT FALSE")
    private boolean onboardingCompleted = false;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
