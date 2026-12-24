package com.nexus.backend.repository;

import com.nexus.backend.model.InstitutionalIdSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface InstitutionalIdSequenceRepository extends JpaRepository<InstitutionalIdSequence, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select sequence from InstitutionalIdSequence sequence where sequence.sequenceKey = :key")
    Optional<InstitutionalIdSequence> findLockedByKey(@Param("key") String key);
}
