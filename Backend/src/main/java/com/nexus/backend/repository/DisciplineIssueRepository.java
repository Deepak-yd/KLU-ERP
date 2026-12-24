package com.nexus.backend.repository;

import com.nexus.backend.model.DisciplineIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface DisciplineIssueRepository extends JpaRepository<DisciplineIssue, Long> {
    List<DisciplineIssue> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<DisciplineIssue> findAllByOrderByCreatedAtDesc();

    @Transactional
    void deleteByUserId(Long userId);
}
