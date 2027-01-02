package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LmsSubmissionRepository extends JpaRepository<LmsSubmission, Long> {
    List<LmsSubmission> findByStudentUsernameOrderBySubmittedAtDesc(String studentUsername);
    List<LmsSubmission> findByAssignmentIdOrderBySubmittedAtDesc(Long assignmentId);
    Optional<LmsSubmission> findFirstByAssignmentIdAndStudentUsernameIgnoreCaseOrderBySubmittedAtDesc(Long assignmentId, String studentUsername);
}
