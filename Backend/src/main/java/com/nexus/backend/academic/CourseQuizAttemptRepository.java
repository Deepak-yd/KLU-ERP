package com.nexus.backend.academic;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface CourseQuizAttemptRepository extends JpaRepository<CourseQuizAttempt,Long> {
    Optional<CourseQuizAttempt> findByQuizIdAndStudentUsernameIgnoreCase(Long quizId,String username);
    List<CourseQuizAttempt> findByQuizIdOrderBySubmittedAtDesc(Long quizId);
}
