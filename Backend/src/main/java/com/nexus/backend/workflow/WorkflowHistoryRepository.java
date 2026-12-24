package com.nexus.backend.workflow;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkflowHistoryRepository extends JpaRepository<WorkflowHistory, Long> {
    List<WorkflowHistory> findByWorkflowInstanceIdOrderByTimestampAsc(Long workflowInstanceId);
}
