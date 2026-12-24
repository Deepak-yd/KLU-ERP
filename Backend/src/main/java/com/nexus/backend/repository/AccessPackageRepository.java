package com.nexus.backend.repository;

import com.nexus.backend.model.AccessPackage;
import com.nexus.backend.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccessPackageRepository extends JpaRepository<AccessPackage, Long> {
    Optional<AccessPackage> findByCode(String code);
    List<AccessPackage> findByTargetRole(Role role);
    Optional<AccessPackage> findFirstByTargetRoleAndSystemDefaultTrue(Role role);
}
