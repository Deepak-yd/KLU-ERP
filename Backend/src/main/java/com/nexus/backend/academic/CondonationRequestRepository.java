package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CondonationRequestRepository extends JpaRepository<CondonationRequest, Long> {
    List<CondonationRequest> findByStudentUsernameOrderByCreatedAtDesc(String studentUsername);
}
