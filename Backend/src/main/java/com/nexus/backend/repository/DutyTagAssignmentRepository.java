package com.nexus.backend.repository;

import com.nexus.backend.model.DutyTagAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface DutyTagAssignmentRepository extends JpaRepository<DutyTagAssignment, Long> {
    List<DutyTagAssignment> findByUserIdAndActiveTrue(Long userId);
    List<DutyTagAssignment> findByUserUsernameAndActiveTrue(String username);

    @Transactional
    void deleteByUserId(Long userId);
}
