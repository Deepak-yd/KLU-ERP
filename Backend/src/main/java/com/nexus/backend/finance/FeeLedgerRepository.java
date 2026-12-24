package com.nexus.backend.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeLedgerRepository extends JpaRepository<FeeLedger, Long> {
    List<FeeLedger> findByStudentIdOrderByCreatedAtDesc(String studentId);
}
