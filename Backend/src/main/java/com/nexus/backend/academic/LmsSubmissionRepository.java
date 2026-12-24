package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LmsSubmissionRepository extends JpaRepository<LmsSubmission, Long> {
    List<LmsSubmission> findByStudentUsernameOrderBySubmittedAtDesc(String studentUsername);
    List<LmsSubmission> findByAssignmentIdOrderBySubmittedAtDesc(Long assignmentId);
}
