package com.nexus.backend.rbac;

import com.nexus.backend.model.ApprovalDelegation;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PeriodLock;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.ApprovalDelegationRepository;
import com.nexus.backend.repository.PeriodLockRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class SegregationOfDutyService {

    private final PeriodLockRepository periodLockRepository;
    private final ApprovalDelegationRepository delegationRepository;

    public SegregationOfDutyService(PeriodLockRepository periodLockRepository) {
        this(periodLockRepository, null);
    }

    @Autowired
    public SegregationOfDutyService(
            PeriodLockRepository periodLockRepository,
            ApprovalDelegationRepository delegationRepository
    ) {
        this.periodLockRepository = periodLockRepository;
        this.delegationRepository = delegationRepository;
    }

    public void assertCreatorNotApprover(String creatorUsername, String approverUsername, String transactionType) {
        if (creatorUsername != null && creatorUsername.equalsIgnoreCase(approverUsername)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Creator cannot approve their own " + transactionType + "."
            );
        }
    }

    public void assertDistinctExamStageActors(String marksEntryUser, String verifierUser, String approverUser) {
        if (marksEntryUser != null && marksEntryUser.equalsIgnoreCase(verifierUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Marks entry user cannot verify the same marks.");
        }
        if (verifierUser != null && verifierUser.equalsIgnoreCase(approverUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Marks verifier cannot publish the same marks.");
        }
    }

    public void assertDistinctFeeActors(String receiptUser, String waiverApproverUser) {
        if (receiptUser != null && receiptUser.equalsIgnoreCase(waiverApproverUser)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Fee collector cannot approve waiver or refund.");
        }
    }

    public void assertDistinctPurchaseActors(String poCreator, String budgetApprover, String grnReceiver) {
        if (poCreator != null && poCreator.equalsIgnoreCase(budgetApprover)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "PO creator cannot approve budget.");
        }
        if (poCreator != null && poCreator.equalsIgnoreCase(grnReceiver)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "PO creator cannot confirm goods receipt alone.");
        }
    }

    public void assertRoleAssignmentAllowed(User actor, User targetUser, Role newRole, String approver) {
        if (actor == null || actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can assign roles.");
        }
    }

    public void assertNotSelfApproval(String requesterUsername, String approverUsername, String requestType) {
        if (requesterUsername != null && requesterUsername.equalsIgnoreCase(approverUsername)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "User cannot approve their own " + requestType + "."
            );
        }
    }

    public void assertNotSelfOrDelegatedApproval(
            User approver,
            String creatorUsername,
            ErpModule module,
            String transactionType
    ) {
        if (approver == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Approver is required.");
        }
        if (approver.getRole() == Role.ADMIN) {
            return;
        }
        assertCreatorNotApprover(creatorUsername, approver.getUsername(), transactionType);
        if (delegationRepository != null && approver.getId() != null && creatorUsername != null) {
            LocalDate today = LocalDate.now();
            boolean delegatedFromCreator = delegationRepository.findByDelegateIdAndActiveTrue(approver.getId()).stream()
                    .filter(d -> d.isCurrentlyActive(today) && d.getModule() == module)
                    .map(ApprovalDelegation::getDelegator)
                    .anyMatch(delegator -> delegator != null && creatorUsername.equalsIgnoreCase(delegator.getUsername()));
            if (delegatedFromCreator) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Delegated approver cannot approve creator's own " + transactionType + "."
                );
            }
        }
    }

    public void assertPeriodOpen(ErpModule module, String periodKey) {
        periodLockRepository.findByModuleAndPeriodKey(module, periodKey)
                .filter(PeriodLock::isLocked)
                .ifPresent(lock -> {
                    throw new ResponseStatusException(
                            HttpStatus.LOCKED,
                            "Period " + periodKey + " for " + module + " is locked."
                    );
                });
    }

    @Transactional
    public PeriodLock lockPeriod(ErpModule module, String periodKey, String lockedBy) {
        PeriodLock lock = periodLockRepository.findByModuleAndPeriodKey(module, periodKey)
                .orElseGet(() -> PeriodLock.builder()
                        .module(module)
                        .periodKey(periodKey)
                        .build());
        lock.setLocked(true);
        lock.setLockedBy(lockedBy);
        lock.setLockedAt(LocalDateTime.now());
        lock.setReopenApprovedBy1(null);
        lock.setReopenApprovedBy2(null);
        lock.setReopenedAt(null);
        return periodLockRepository.save(lock);
    }

    @Transactional
    public PeriodLock reopenPeriod(ErpModule module, String periodKey, String approver1, String approver2) {
        if (approver1 == null || approver1.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approver is required to reopen a locked period.");
        }
        PeriodLock lock = periodLockRepository.findByModuleAndPeriodKey(module, periodKey)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Period lock not found."));
        lock.setLocked(false);
        lock.setReopenApprovedBy1(approver1);
        lock.setReopenApprovedBy2(approver2 == null || approver2.isBlank() ? approver1 : approver2);
        lock.setReopenedAt(LocalDateTime.now());
        return periodLockRepository.save(lock);
    }
}
