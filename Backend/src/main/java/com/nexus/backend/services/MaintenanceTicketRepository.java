package com.nexus.backend.services;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.List;

public interface MaintenanceTicketRepository extends JpaRepository<MaintenanceTicket, Long> {
    List<MaintenanceTicket> findByRaisedBy(String raisedBy);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from MaintenanceTicket x where x.id = :id")
    Optional<MaintenanceTicket> lockById(@Param("id") Long id);
}
