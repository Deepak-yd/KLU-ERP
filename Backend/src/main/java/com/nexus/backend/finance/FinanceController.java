package com.nexus.backend.finance;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/finance")
@CrossOrigin(origins = "*")
public class FinanceController {

    private final FeeLedgerRepository ledgerRepository;
    private final FeeWaiverRequestRepository waiverRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    public FinanceController(
            FeeLedgerRepository ledgerRepository,
            FeeWaiverRequestRepository waiverRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.ledgerRepository = ledgerRepository;
        this.waiverRepository = waiverRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.sodService = sodService;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    @GetMapping("/fees")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<FeeLedger> getFees(@AuthenticationPrincipal UserDetails userDetails) {
        var user = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (user.getRole() == Role.STUDENT) {
            List<FeeLedger> current = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername());
            Student student = studentRepository.findByUser(user).orElse(null);
            boolean hasOpenDemand = current.stream()
                    .anyMatch(l -> "DUE".equalsIgnoreCase(l.getStatus()) || "PARTIAL".equalsIgnoreCase(l.getStatus()));
            if (!hasOpenDemand && student != null && student.getFeeDue() != null && student.getFeeDue() > 0) {
                ledgerRepository.save(FeeLedger.builder()
                        .studentId(user.getUsername())
                        .feeHead("SEMESTER TUITION FEE")
                        .amount(student.getFeeDue())
                        .paidAmount(0.0)
                        .status("DUE")
                        .collectedBy("SYSTEM")
                        .createdAt(LocalDateTime.now())
                        .build());
                current = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername());
            }
            return current;
        }
        return ledgerRepository.findAll();
    }

    @PostMapping("/fees/demand")
    @PreAuthorize("hasRole('ADMIN')")
    public FeeLedger createDemand(@RequestBody FeeDemandRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeLedger saved = ledgerRepository.save(FeeLedger.builder()
                .studentId(request.studentId())
                .feeHead(request.feeHead())
                .amount(request.amount())
                .paidAmount(0.0)
                .status("DUE")
                .collectedBy(userDetails.getUsername())
                .createdAt(LocalDateTime.now())
                .build());
        syncStudentFeeDue(request.studentId());
        return saved;
    }

    @PostMapping("/fees/{id}/pay")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    @Transactional
    public FeeLedger payFee(
            @PathVariable Long id,
            @RequestBody FeePayRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeLedger ledger = ledgerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fee record not found."));
        double newPaid = ledger.getPaidAmount() + request.amount();
        ledger.setPaidAmount(Math.min(ledger.getAmount(), newPaid));
        ledger.setStatus(ledger.getPaidAmount() >= ledger.getAmount() ? "PAID" : "PARTIAL");
        ledger.setReceiptNo("RCP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        ledger.setCollectedBy(userDetails.getUsername());
        FeeLedger saved = ledgerRepository.save(ledger);

        syncStudentFeeDue(ledger.getStudentId());
        eventBusService.publish(DomainEventType.FEE_PAYMENT_RECEIVED, ErpModule.FEES,
                "STUDENT_RECORDS,EXAMINATION", ledger.getReceiptNo(),
                "{\"studentId\":\"" + ledger.getStudentId() + "\",\"paid\":" + request.amount() + "}");
        return saved;
    }

    @PostMapping("/waivers")
    @PreAuthorize("hasRole('STUDENT')")
    public FeeWaiverRequest applyWaiver(@RequestBody WaiverApplyRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        return waiverRepository.save(FeeWaiverRequest.builder()
                .studentId(userDetails.getUsername())
                .ledgerId(request.ledgerId())
                .waiverAmount(request.waiverAmount())
                .reason(request.reason())
                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @GetMapping("/waivers")
    @PreAuthorize("isAuthenticated()")
    public List<FeeWaiverRequest> listWaivers(@AuthenticationPrincipal UserDetails userDetails) {
        var user = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (user.getRole() == Role.STUDENT) {
            return waiverRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername());
        }
        return waiverRepository.findAll();
    }

    @PostMapping("/waivers/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public FeeWaiverRequest approveWaiver(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeWaiverRequest waiver = waiverRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Waiver request not found."));
        FeeLedger ledger = ledgerRepository.findById(waiver.getLedgerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fee ledger not found."));
        waiver.setStatus("APPROVED");
        waiver.setApprovedBy(userDetails.getUsername());
        ledger.setAmount(Math.max(0.0, ledger.getAmount() - waiver.getWaiverAmount()));
        if (ledger.getPaidAmount() >= ledger.getAmount()) {
            ledger.setStatus("WAIVED");
        }
        ledgerRepository.save(ledger);
        syncStudentFeeDue(ledger.getStudentId());

        auditService.record(userDetails.getUsername(), "ADMIN", ErpModule.FEES,
                "FeeWaiverRequest", String.valueOf(id), "APPROVE_WAIVER", "WARNING",
                waiver.getReason(), "PENDING", "APPROVED");
        return waiverRepository.save(waiver);
    }

    @PostMapping("/waivers/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public FeeWaiverRequest rejectWaiver(
            @PathVariable Long id,
            @RequestParam(defaultValue = "Not eligible") String reason,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        FeeWaiverRequest waiver = waiverRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Waiver request not found."));
        waiver.setStatus("REJECTED");
        waiver.setApprovedBy(userDetails.getUsername());
        auditService.record(userDetails.getUsername(), "ADMIN", ErpModule.FEES,
                "FeeWaiverRequest", String.valueOf(id), "REJECT_WAIVER", "INFO", reason, "PENDING", "REJECTED");
        return waiverRepository.save(waiver);
    }

    @PostMapping("/fees/{id}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public FeeLedger refundFee(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeLedger ledger = ledgerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fee ledger not found."));
        double refunded = ledger.getPaidAmount();
        ledger.setPaidAmount(0.0);
        ledger.setStatus("REFUNDED");
        FeeLedger saved = ledgerRepository.save(ledger);
        syncStudentFeeDue(ledger.getStudentId());
        auditService.record(userDetails.getUsername(), "ADMIN", ErpModule.FEES,
                "FeeLedger", String.valueOf(id), "REFUND_W6", "WARNING",
                "Refunded " + refunded, "PAID", "REFUNDED");
        return saved;
    }

    private void syncStudentFeeDue(String studentId) {
        Student student = studentRepository.findByInstitutionalId(studentId)
                .or(() -> userRepository.findByUsername(studentId).flatMap(studentRepository::findByUser))
                .orElse(null);
        if (student == null) return;
        double due = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .mapToDouble(l -> Math.max(0.0, l.getAmount() - l.getPaidAmount()))
                .sum();
        student.setFeeDue(due);
        studentRepository.save(student);
    }

    public record FeeDemandRequest(String studentId, String feeHead, Double amount) {}
    public record FeePayRequest(Double amount) {}
    public record WaiverApplyRequest(Long ledgerId, Double waiverAmount, String reason) {}
}
