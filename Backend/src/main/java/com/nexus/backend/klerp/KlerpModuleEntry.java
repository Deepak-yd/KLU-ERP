package com.nexus.backend.klerp;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "KlerpModuleEntries")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KlerpModuleEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "module_key", nullable = false, length = 64)
    private String moduleKey; // CAREER_CHOICE, CRT, COUNSELLING_DIARY, CLUBS, FEEDBACK, PSYCHOMETRIC, REGISTRAR_OFFICE, TRANSPORT, TICKETING, TIMETABLE, PHD_EXIT_SURVEY

    @Column(name = "owner_username", nullable = false)
    private String ownerUsername;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "meta_value")
    private String metaValue; // e.g., route/stop, rating, score, certificate type, slot

    @Column(nullable = false)
    private String status; // SUBMITTED, IN_REVIEW, APPROVED, RESOLVED, REJECTED

    @Column(name = "handler_role")
    private String handlerRole;

    @Column(name = "handled_by")
    private String handledBy;

    @Column(name = "handler_notes", length = 1000)
    private String handlerNotes;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
