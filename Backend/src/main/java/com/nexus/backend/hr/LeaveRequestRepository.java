package com.nexus.backend.hr;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByEmployeeUsernameOrderByCreatedAtDesc(String employeeUsername);
}
