package com.nexus.backend.services;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.List;

public interface ProcurementIndentRepository extends JpaRepository<ProcurementIndent, Long> {
    List<ProcurementIndent> findByRequestedBy(String requestedBy);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from ProcurementIndent x where x.id = :id")
    Optional<ProcurementIndent> lockById(@Param("id") Long id);
}
