package com.nexus.backend.governance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "PlacementDrives")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlacementDrive {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Column(name = "job_role", nullable = false)
    private String jobRole;

    @Column(name = "min_cgpa", nullable = false)
    private Double minCgpa;

    @Column(name = "ctc_lpa")
    private Double ctcLpa;

    @Column(name = "drive_date")
    private LocalDate driveDate;

    @Column(nullable = false)
    private String status; // OPEN, CLOSED
}
