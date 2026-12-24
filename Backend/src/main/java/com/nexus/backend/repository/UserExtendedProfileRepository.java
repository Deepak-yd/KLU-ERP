package com.nexus.backend.repository;

import com.nexus.backend.model.UserExtendedProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface UserExtendedProfileRepository extends JpaRepository<UserExtendedProfile, Long> {
    Optional<UserExtendedProfile> findByUserId(Long userId);

    @Transactional
    void deleteByUserId(Long userId);
}
