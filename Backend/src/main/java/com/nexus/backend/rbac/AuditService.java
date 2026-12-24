package com.nexus.backend.rbac;

import com.nexus.backend.model.AuditLog;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public AuditLog record(
            String actorUsername,
            String actorRole,
            ErpModule module,
            String entityType,
            String entityId,
            String action,
            String severity,
            String reason,
            String beforeState,
            String afterState
    ) {
        AuditLog entry = AuditLog.builder()
                .event(String.format("[%s] %s %s:%s (%s)", module, actorUsername, entityType, entityId, action))
                .timestamp(LocalDateTime.now())
                .severity(severity == null ? "INFO" : severity)
                .actorUsername(actorUsername)
                .actorRole(actorRole)
                .module(module)
                .entityType(entityType)
                .entityId(entityId)
                .action(action)
                .reason(reason)
                .beforeState(beforeState)
                .afterState(afterState)
                .build();
        return auditLogRepository.save(entry);
    }
}
