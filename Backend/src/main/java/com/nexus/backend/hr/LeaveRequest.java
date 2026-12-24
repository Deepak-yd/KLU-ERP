package com.nexus.backend.hr;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "LeaveRequests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_username", nullable = false)
    private String employeeUsername;

    @Column(name = "leave_type", nullable = false)
    private String leaveType; // CASUAL, EARNED, SABBATICAL, MEDICAL

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "substitute_username")
    private String substituteUsername;

    @Column(length = 500)
    private String reason;

    @Column(nullable = false)
    private String status; // PENDING, HOD_APPROVED, HR_CONFIRMED, REJECTED

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
