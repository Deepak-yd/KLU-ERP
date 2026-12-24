package com.nexus.backend.events;

import com.nexus.backend.model.ErpModule;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "DomainEventOutbox")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DomainEventOutbox {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false)
    private DomainEventType eventType;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_module", nullable = false)
    private ErpModule sourceModule;

    @Column(name = "target_modules", nullable = false)
    private String targetModules;

    @Column(name = "correlation_id")
    private String correlationId;

    @Column(name = "payload_json", columnDefinition = "TEXT")
    private String payloadJson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventOutboxStatus status;

    @Builder.Default
    @Column(name = "retry_count", nullable = false)
    private int retryCount = 0;

    @Builder.Default
    @Column(name = "max_retries", nullable = false)
    private int maxRetries = 3;

    @Column(name = "next_retry_at")
    private LocalDateTime nextRetryAt;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;
}
