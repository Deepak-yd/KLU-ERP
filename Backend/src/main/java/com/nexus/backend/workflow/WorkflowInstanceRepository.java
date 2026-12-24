package com.nexus.backend.workflow;

import com.nexus.backend.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface WorkflowInstanceRepository extends JpaRepository<WorkflowInstance, Long> {
    List<WorkflowInstance> findByInitiatorUsernameOrderByUpdatedAtDesc(String initiatorUsername);
    List<WorkflowInstance> findByCurrentApproverRoleAndStatusInOrderByUpdatedAtDesc(Role role, List<WorkflowStatus> statuses);
    List<WorkflowInstance> findByStatusInAndSlaDueAtBeforeAndEscalatedFalse(List<WorkflowStatus> statuses, LocalDateTime now);
}
