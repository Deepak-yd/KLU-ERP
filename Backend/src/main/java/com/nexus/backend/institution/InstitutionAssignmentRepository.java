package com.nexus.backend.institution;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface InstitutionAssignmentRepository extends JpaRepository<InstitutionAssignment,Long>{
 List<InstitutionAssignment> findByUsernameIgnoreCaseAndActiveTrue(String username);
 boolean existsByScopeIdAndActiveTrue(Long scopeId);
}
