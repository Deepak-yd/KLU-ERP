package com.nexus.backend.governance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ResearchProjects")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResearchProject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pi_username", nullable = false)
    private String piUsername;

    @Column(nullable = false)
    private String title;

    @Column(name = "funding_agency")
    private String fundingAgency;

    @Column(name = "grant_amount")
    private Double grantAmount;

    @Column(nullable = false)
    private String status; // PROPOSED, HOD_ENDORSED, DEAN_APPROVED, SANCTIONED

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
