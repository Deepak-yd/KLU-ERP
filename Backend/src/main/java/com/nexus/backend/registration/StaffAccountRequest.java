package com.nexus.backend.registration;

import com.nexus.backend.model.Role;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name="erp_staff_account_requests")
@Getter @Setter @NoArgsConstructor
public class StaffAccountRequest {
    @Id @Column(length=36) private String reference;
    @Enumerated(EnumType.STRING) @Column(nullable=false,length=32) private Role requestedRole;
    @Column(nullable=false,length=120) private String applicantName;
    @Column(nullable=false,length=180) private String email;
    @Column(unique=true,length=180) private String openEmail;
    @Column(nullable=false,length=40) private String phone;
    @Column(length=100) private String department;
    @Column(nullable=false,length=500) private String appointmentReference;
    @Column(nullable=false,length=32) private String status;
    @Column(length=120) private String reviewedBy;
    @Column(length=500) private String reviewNote;
    @Column(length=120) private String approvedBy;
    @Column(length=500) private String rejectionReason;
    private Long accountId;
    @Column(length=120) private String username;
    @com.fasterxml.jackson.annotation.JsonIgnore @Column(length=100) private String activationHash;
    private LocalDateTime activationExpiresAt;
    @Column(nullable=false) private LocalDateTime createdAt;
    @Column(nullable=false) private LocalDateTime updatedAt;
}
