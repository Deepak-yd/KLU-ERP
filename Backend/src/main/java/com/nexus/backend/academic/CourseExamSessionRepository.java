package com.nexus.backend.academic;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface CourseExamSessionRepository extends JpaRepository<CourseExamSession,Long> {
    Optional<CourseExamSession> findByQuizIdAndStudentUsernameIgnoreCase(Long quizId,String username);
    List<CourseExamSession> findByQuizId(Long quizId);
}
