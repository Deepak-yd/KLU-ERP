package com.nexus.backend.services;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HostelGatePassRepository extends JpaRepository<HostelGatePass, Long> {
    List<HostelGatePass> findByStudentUsernameOrderByOutTimeDesc(String studentUsername);
    List<HostelGatePass> findTop5ByStudentUsernameOrderByOutTimeDesc(String studentUsername);
    List<HostelGatePass> findTop5ByOrderByOutTimeDesc();
    long countByStatus(String status);
}
