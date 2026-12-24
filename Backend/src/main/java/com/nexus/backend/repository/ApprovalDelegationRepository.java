package com.nexus.backend.repository;

import com.nexus.backend.model.ApprovalDelegation;
import com.nexus.backend.model.ErpModule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface ApprovalDelegationRepository extends JpaRepository<ApprovalDelegation, Long> {
    List<ApprovalDelegation> findByDelegateIdAndActiveTrue(Long delegateId);
    List<ApprovalDelegation> findByDelegatorIdAndModuleAndActiveTrue(Long delegatorId, ErpModule module);

    @Transactional
    void deleteByDelegateIdOrDelegatorId(Long delegateId, Long delegatorId);
}
