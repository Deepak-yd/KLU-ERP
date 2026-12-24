package com.nexus.backend.repository;

import com.nexus.backend.model.PasswordResetToken;
import com.nexus.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    void deleteByUser(User user);

    boolean existsByUserAndCreatedAtAfter(User user, Instant createdAt);

    Optional<PasswordResetToken> findByTokenHashAndExpiresAtAfter(String tokenHash, Instant now);
}
