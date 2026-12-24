package com.nexus.backend.hr;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "PayrollRuns")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PayrollRun {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "period_key", nullable = false)
    private String periodKey; // e.g. 2026-12

    @Column(name = "employee_username", nullable = false)
    private String employeeUsername;

    @Column(name = "gross_salary", nullable = false)
    private Double grossSalary;

    @Column(name = "deductions", nullable = false)
    private Double deductions;

    @Column(name = "net_salary", nullable = false)
    private Double netSalary;

    @Column(nullable = false)
    private String status; // COMPUTED, FINANCE_CHECKED, APPROVED

    @Column(name = "computed_by", nullable = false)
    private String computedBy;

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
