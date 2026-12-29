package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "Notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String type; // ALARM, INFO, WARNING, SUCCESS
    private String text;

    @Builder.Default
    @Column(name = "is_read")
    private Boolean read = false;

    @Column(name = "source_module", length = 64)
    private String sourceModule;

    @Column(name = "correlation_id", length = 128)
    private String correlationId;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @ManyToOne
    @JoinColumn(name = "userId")
    private User user;
}
