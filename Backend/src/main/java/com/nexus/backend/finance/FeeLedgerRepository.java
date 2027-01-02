package com.nexus.backend.finance;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FeeLedgerRepository extends JpaRepository<FeeLedger, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from FeeLedger f where f.id = :id")
    Optional<FeeLedger> lockById(@Param("id") Long id);
    List<FeeLedger> findByStudentIdOrderByCreatedAtDesc(String studentId);
}
