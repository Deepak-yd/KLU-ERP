package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SemesterRegistrationAccessRepository extends JpaRepository<SemesterRegistrationAccess, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select a from SemesterRegistrationAccess a where upper(a.studentUsername)=upper(:student) and upper(a.semester)=upper(:semester)")
    Optional<SemesterRegistrationAccess> lockAccess(@org.springframework.data.repository.query.Param("student") String student,
             @org.springframework.data.repository.query.Param("semester") String semester);
    List<SemesterRegistrationAccess> findByStudentUsernameOrderByGrantedAtDesc(String studentUsername);
    Optional<SemesterRegistrationAccess> findByStudentUsernameIgnoreCaseAndSemesterIgnoreCase(
            String studentUsername,
            String semester
    );
}
