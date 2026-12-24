package com.nexus.backend.klerp;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface NoDueClearanceRepository extends JpaRepository<NoDueClearance, Long> {
    Optional<NoDueClearance> findByStudentUsername(String studentUsername);
}
