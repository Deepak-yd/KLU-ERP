package com.nexus.backend.events;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DomainEventOutboxRepository extends JpaRepository<DomainEventOutbox, Long> {
    List<DomainEventOutbox> findByStatusInOrderByCreatedAtAsc(List<EventOutboxStatus> statuses);
    List<DomainEventOutbox> findTop50ByOrderByCreatedAtDesc();
}
