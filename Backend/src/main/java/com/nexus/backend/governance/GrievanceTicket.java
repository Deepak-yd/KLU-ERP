package com.nexus.backend.governance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "GrievanceTickets")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GrievanceTicket {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "filer_username")
    private String filerUsername; // null if anonymous

    @Builder.Default
    @Column(nullable = false)
    private boolean anonymous = false;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(nullable = false)
    private String status; // FILED, COMMITTEE_ASSIGNED, RESOLVED

    @Column(length = 1000)
    private String resolution;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
