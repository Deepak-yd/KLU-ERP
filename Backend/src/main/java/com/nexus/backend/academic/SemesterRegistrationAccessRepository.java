package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SemesterRegistrationAccessRepository extends JpaRepository<SemesterRegistrationAccess, Long> {
    List<SemesterRegistrationAccess> findByStudentUsernameOrderByGrantedAtDesc(String studentUsername);
    Optional<SemesterRegistrationAccess> findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(
            String studentUsername,
            String semester
    );
}
