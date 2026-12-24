package com.nexus.backend.klerp;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KlerpModuleEntryRepository extends JpaRepository<KlerpModuleEntry, Long> {
    List<KlerpModuleEntry> findByModuleKeyOrderByCreatedAtDesc(String moduleKey);
    List<KlerpModuleEntry> findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(String moduleKey, String ownerUsername);
}
