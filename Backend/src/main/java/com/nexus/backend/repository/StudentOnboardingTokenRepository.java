package com.nexus.backend.repository;

import com.nexus.backend.model.StudentOnboardingToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface StudentOnboardingTokenRepository extends JpaRepository<StudentOnboardingToken, Long> {
    Optional<StudentOnboardingToken> findTopByUniversityIdIgnoreCaseOrderByCreatedAtDesc(String universityId);
    Optional<StudentOnboardingToken> findTopByUniversityIdIgnoreCaseAndCodeHashOrderByCreatedAtDesc(
            String universityId,
            String codeHash
    );
    List<StudentOnboardingToken> findByUserIdAndUsedAtIsNull(Long userId);
    List<StudentOnboardingToken> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Transactional
    void deleteByUserId(Long userId);
}
