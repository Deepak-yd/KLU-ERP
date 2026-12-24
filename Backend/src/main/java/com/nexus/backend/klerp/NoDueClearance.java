package com.nexus.backend.klerp;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "NoDueClearances")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NoDueClearance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Builder.Default
    @Column(name = "library_cleared", nullable = false)
    private boolean libraryCleared = false;

    @Builder.Default
    @Column(name = "hostel_cleared", nullable = false)
    private boolean hostelCleared = false;

    @Builder.Default
    @Column(name = "accounts_cleared", nullable = false)
    private boolean accountsCleared = false;

    @Builder.Default
    @Column(name = "transport_cleared", nullable = false)
    private boolean transportCleared = false;

    @Builder.Default
    @Column(name = "store_cleared", nullable = false)
    private boolean storeCleared = false;

    @Builder.Default
    @Column(name = "department_cleared", nullable = false)
    private boolean departmentCleared = false;

    @Column(nullable = false)
    private String status; // PENDING, PARTIAL, CLEARED

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
