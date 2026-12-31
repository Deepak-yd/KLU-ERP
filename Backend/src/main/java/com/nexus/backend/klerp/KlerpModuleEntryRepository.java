package com.nexus.backend.klerp;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KlerpModuleEntryRepository extends JpaRepository<KlerpModuleEntry, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from KlerpModuleEntry e where e.id = :id")
    java.util.Optional<KlerpModuleEntry> lockById(@org.springframework.data.repository.query.Param("id") Long id);
    List<KlerpModuleEntry> findByModuleKeyOrderByCreatedAtDesc(String moduleKey);
    List<KlerpModuleEntry> findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(String moduleKey, String ownerUsername);
}
