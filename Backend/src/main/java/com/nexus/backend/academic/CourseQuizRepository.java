package com.nexus.backend.academic;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
public interface CourseQuizRepository extends JpaRepository<CourseQuiz,Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from CourseQuiz q where q.id=:id")
    Optional<CourseQuiz> lockQuiz(@Param("id") Long id);
}
