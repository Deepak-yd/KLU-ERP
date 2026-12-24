package com.nexus.backend.events;

import com.nexus.backend.model.ErpModule;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventBusService {

    public record DispatchedDomainEvent(DomainEventOutbox outbox) {}

    private final DomainEventOutboxRepository outboxRepository;
    private final ApplicationEventPublisher eventPublisher;

    public EventBusService(
            DomainEventOutboxRepository outboxRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.outboxRepository = outboxRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public DomainEventOutbox publish(
            DomainEventType eventType,
            ErpModule sourceModule,
            String targetModules,
            String correlationId,
            String payloadJson
    ) {
        LocalDateTime now = LocalDateTime.now();
        DomainEventOutbox entry = outboxRepository.save(DomainEventOutbox.builder()
                .eventType(eventType)
                .sourceModule(sourceModule)
                .targetModules(targetModules == null ? "ALL_SUBSCRIBERS" : targetModules)
                .correlationId(correlationId)
                .payloadJson(payloadJson)
                .status(EventOutboxStatus.PENDING)
                .retryCount(0)
                .maxRetries(3)
                .createdAt(now)
                .build());
        return dispatchSingle(entry);
    }

    @Transactional
    public int processRetryQueue() {
        LocalDateTime now = LocalDateTime.now();
        List<DomainEventOutbox> due = outboxRepository.findByStatusInOrderByCreatedAtAsc(
                List.of(EventOutboxStatus.PENDING, EventOutboxStatus.FAILED_RETRY)
        );
        int processed = 0;
        for (DomainEventOutbox entry : due) {
            if (entry.getNextRetryAt() == null || !entry.getNextRetryAt().isAfter(now)) {
                dispatchSingle(entry);
                processed++;
            }
        }
        return processed;
    }

    @Transactional
    public DomainEventOutbox retryDeadLetter(Long id) {
        DomainEventOutbox entry = outboxRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Outbox event not found."));
        entry.setStatus(EventOutboxStatus.PENDING);
        entry.setNextRetryAt(null);
        entry.setLastError(null);
        return dispatchSingle(entry);
    }

    private DomainEventOutbox dispatchSingle(DomainEventOutbox entry) {
        try {
            eventPublisher.publishEvent(new DispatchedDomainEvent(entry));
            entry.setStatus(EventOutboxStatus.PROCESSED);
            entry.setProcessedAt(LocalDateTime.now());
            entry.setLastError(null);
        } catch (Exception ex) {
            int nextRetry = entry.getRetryCount() + 1;
            entry.setRetryCount(nextRetry);
            entry.setLastError(ex.getMessage());
            if (nextRetry >= entry.getMaxRetries()) {
                entry.setStatus(EventOutboxStatus.DEAD_LETTER);
            } else {
                entry.setStatus(EventOutboxStatus.FAILED_RETRY);
                entry.setNextRetryAt(LocalDateTime.now().plusMinutes(5L * nextRetry));
            }
        }
        return outboxRepository.save(entry);
    }
}
