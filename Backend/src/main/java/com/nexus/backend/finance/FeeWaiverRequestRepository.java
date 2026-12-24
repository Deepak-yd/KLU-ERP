package com.nexus.backend.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeWaiverRequestRepository extends JpaRepository<FeeWaiverRequest, Long> {
    List<FeeWaiverRequest> findByStudentIdOrderByCreatedAtDesc(String studentId);
}
