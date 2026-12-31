package com.nexus.backend.services;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.util.Optional;

import java.util.List;

public interface HostelGatePassRepository extends JpaRepository<HostelGatePass, Long> {
    List<HostelGatePass> findByStudentUsernameOrderByOutTimeDesc(String studentUsername);
    List<HostelGatePass> findTop5ByStudentUsernameOrderByOutTimeDesc(String studentUsername);
    List<HostelGatePass> findTop5ByOrderByOutTimeDesc();
    long countByStatus(String status);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from HostelGatePass x where x.id = :id")
    Optional<HostelGatePass> lockById(@Param("id") Long id);
}
