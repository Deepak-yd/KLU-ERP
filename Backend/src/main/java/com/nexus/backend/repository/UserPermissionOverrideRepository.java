package com.nexus.backend.repository;

import com.nexus.backend.model.UserPermissionOverride;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface UserPermissionOverrideRepository extends JpaRepository<UserPermissionOverride, Long> {
    List<UserPermissionOverride> findByUserId(Long userId);
    boolean existsByUserId(Long userId);

    @Transactional
    void deleteByUserId(Long userId);
}
