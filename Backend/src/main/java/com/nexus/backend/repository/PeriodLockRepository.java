package com.nexus.backend.repository;

import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PeriodLock;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PeriodLockRepository extends JpaRepository<PeriodLock, Long> {
    Optional<PeriodLock> findByModuleAndPeriodKey(ErpModule module, String periodKey);
    boolean existsByModuleAndLockedTrue(ErpModule module);
    List<PeriodLock> findByLockedTrue();
}
