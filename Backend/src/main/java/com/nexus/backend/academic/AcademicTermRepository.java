package com.nexus.backend.academic;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface AcademicTermRepository extends JpaRepository<AcademicTerm, String> {
    List<AcademicTerm> findAllByOrderByStartsAtDesc();
}
