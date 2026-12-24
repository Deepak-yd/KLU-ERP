package com.nexus.backend.hr;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PayrollRunRepository extends JpaRepository<PayrollRun, Long> {
    List<PayrollRun> findByEmployeeUsernameOrderByCreatedAtDesc(String employeeUsername);
    List<PayrollRun> findByPeriodKeyOrderByEmployeeUsernameAsc(String periodKey);
}
