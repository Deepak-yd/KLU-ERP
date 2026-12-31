package com.nexus.backend.finance;

import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.klerp.KlerpPortalCatalog;
import com.nexus.backend.klerp.NoDueClearance;
import com.nexus.backend.klerp.NoDueClearanceRepository;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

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

    @Autowired(required = false)
    private com.nexus.backend.academic.AcademicTermService termService;
    @Autowired(required = false)
    private com.nexus.backend.institution.InstitutionService institutionService;
    @Autowired(required = false)
    private PaymentTransactionRepository paymentTransactionRepository;

    @Autowired(required = false)
    private NoDueClearanceRepository noDueClearanceRepository;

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

    @GetMapping("/fee-heads")
    @PreAuthorize("isAuthenticated()")
    public List<KlerpPortalCatalog.KlerpFeeHeadSpec> listKlerpFeeHeads() {
        return KlerpPortalCatalog.FEE_PAYMENT_HEADS;
    }

    @GetMapping("/fee-structure")
    @PreAuthorize("isAuthenticated()")
    public FeeStructureResponse getFeeStructure(
            @RequestParam(required = false) String studentId,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        var actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if(actor.getRole()==Role.ADMISSION)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Use Admission Finance.");
        String targetStudent = actor.getRole() == Role.STUDENT || studentId == null || studentId.isBlank()
                ? actor.getUsername()
                : studentId.trim();

        List<FeeLedger> items = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(targetStudent).stream()
                .peek(l -> {
                    if (l.getSemester() == null || l.getSemester().isBlank()) {
                        l.setSemester("2026-27 ODD");
                    }
                })
                .filter(l -> semester == null || semester.isBlank() || semester.equalsIgnoreCase(l.getSemester()))
                .toList();

        double totalAmount = items.stream().mapToDouble(l -> l.getAmount() == null ? 0.0 : l.getAmount()).sum();
        double totalPaid = items.stream().mapToDouble(l -> l.getPaidAmount() == null ? 0.0 : l.getPaidAmount()).sum();
        double totalDue = Math.max(0.0, totalAmount - totalPaid);

        return new FeeStructureResponse(
                targetStudent,
                semester == null || semester.isBlank() ? "ALL" : semester.trim().toUpperCase(),
                totalAmount,
                totalPaid,
                totalDue,
                totalDue <= 0.0 ? "CLEARED" : "DUES_PENDING",
                items,
                KlerpPortalCatalog.FEE_PAYMENT_HEADS
        );
    }

    /**
     * KL ERP student_fee_dues 5-table breakdown (Sem, Hostel, Transport, Fine, and Consolidated Due List).
     */
    @GetMapping("/student-fee-dues")
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    public StudentFeeDuesReport getStudentFeeDuesReport(
            @RequestParam(required = false) String studentId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if(actor.getRole()==Role.ADMISSION)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Use Admission Finance.");
        String targetStudent = actor.getRole() == Role.STUDENT || studentId == null || studentId.isBlank()
                ? actor.getUsername()
                : studentId.trim();
        User targetUser = userRepository.findByUsername(targetStudent).orElse(actor);
        Student student = studentRepository.findByInstitutionalId(targetStudent)
                .or(() -> studentRepository.findByUser(targetUser))
                .orElse(null);

        List<FeeLedger> allLedgers = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(targetStudent);
        Map<Long, Double> approvedWaiverByLedger = waiverRepository.findByStudentIdOrderByCreatedAtDesc(targetStudent).stream()
                .filter(w -> "APPROVED".equalsIgnoreCase(w.getStatus()))
                .collect(Collectors.groupingBy(
                        FeeWaiverRequest::getLedgerId,
                        Collectors.summingDouble(w -> w.getWaiverAmount() == null ? 0.0 : w.getWaiverAmount())
                ));

        List<PaymentTransaction> capturedTxs = paymentTransactionRepository == null
                ? List.of()
                : paymentTransactionRepository.findByStudentUsernameOrderByCreatedAtDesc(targetStudent).stream()
                .filter(tx -> "CAPTURED".equalsIgnoreCase(tx.getStatus()))
                .toList();

        List<SemFeeDueRow> semFeeDues = new ArrayList<>();
        List<HostelFeeDueRow> hostelFeeDues = new ArrayList<>();
        List<TransportFeeDueRow> transportFeeDues = new ArrayList<>();
        List<FineFeeDueRow> fineFeeDues = new ArrayList<>();

        double semDueSum = 0.0;
        double hostelDueSum = 0.0;
        double transportDueSum = 0.0;
        double reregDueSum = 0.0;
        double bettermentDueSum = 0.0;
        double certDueSum = 0.0;
        double detainedDueSum = 0.0;
        double fineDueSum = 0.0;
        double otherDueSum = 0.0;

        int semIdx = 1;
        int hostelIdx = 1;
        int transportIdx = 1;
        int fineIdx = 1;

        for (FeeLedger ledger : allLedgers) {
            String rawHead = ledger.getFeeHead() == null ? "SEMESTER TUITION FEE" : ledger.getFeeHead().trim().toUpperCase(Locale.ROOT);
            String semRaw = ledger.getSemester() == null || ledger.getSemester().isBlank() ? "2026-27 ODD" : ledger.getSemester().trim();
            String acYear = SemesterCourseRegistrationService.parseAcademicYear(semRaw);
            String semTerm = SemesterCourseRegistrationService.parseSemesterTerm(semRaw);
            int studyYear = computeStudyYear(student, semRaw);

            double toPay = ledger.getAmount() == null ? 0.0 : ledger.getAmount();
            double paid = ledger.getPaidAmount() == null ? 0.0 : ledger.getPaidAmount();
            double due = Math.max(0.0, toPay - paid);
            double waiver = approvedWaiverByLedger.getOrDefault(ledger.getId(), 0.0);
            double grossBeforeConcession = toPay + waiver;
            String receipts = formatReceiptDetails(ledger, capturedTxs);

            if (rawHead.contains("HOSTEL") || rawHead.contains("POWER METER")) {
                hostelDueSum += due;
                String campusName = targetUser.getHostelBlock() != null && !targetUser.getHostelBlock().isBlank() ? "KLVZA" : " ";
                String roomType = targetUser.getRoomNumber() != null && !targetUser.getRoomNumber().isBlank() ? targetUser.getHostelBlock() + " - " + targetUser.getRoomNumber() : "Allocated Room";
                boolean mess = rawHead.contains("MESS");
                boolean elec = rawHead.contains("ELECTRIC") || rawHead.contains("POWER");
                boolean reg = rawHead.contains("REG");
                hostelFeeDues.add(new HostelFeeDueRow(
                        hostelIdx++, acYear, studyYear, semTerm, campusName, roomType,
                        (!mess && !elec && !reg) ? toPay : 0.0,
                        reg ? toPay : 0.0,
                        elec ? toPay : 0.0,
                        mess ? toPay : 0.0,
                        toPay, paid, waiver, due, receipts
                ));
            } else if (rawHead.contains("TRANSPORT") || rawHead.contains("BUS")) {
                transportDueSum += due;
                transportFeeDues.add(new TransportFeeDueRow(
                        transportIdx++, acYear, studyYear, semTerm, toPay, paid, waiver, due, receipts
                ));
            } else if (rawHead.contains("FINE") || rawHead.contains("NODUE") || rawHead.contains("NO DUE") || rawHead.contains("DUE") || rawHead.contains("PENALTY")) {
                fineDueSum += due;
                fineFeeDues.add(new FineFeeDueRow(
                        fineIdx++, acYear, studyYear, semTerm,
                        ledger.getFeeHead() + "::Amount To Pay:" + Math.round(toPay),
                        paid, due, receipts
                ));
            } else {
                if (rawHead.contains("RE REG") || rawHead.contains("REREG")) {
                    reregDueSum += due;
                } else if (rawHead.contains("BETTER")) {
                    bettermentDueSum += due;
                } else if (rawHead.contains("CERTIFICAT") || rawHead.contains("COURSERA")) {
                    certDueSum += due;
                } else if (rawHead.contains("DETAIN")) {
                    detainedDueSum += due;
                } else if (rawHead.contains("TUITION") || rawHead.contains("SEM") || rawHead.contains("EXAM")) {
                    semDueSum += due;
                } else {
                    otherDueSum += due;
                }
                semFeeDues.add(new SemFeeDueRow(
                        semIdx++, acYear, studyYear, semTerm,
                        grossBeforeConcession, waiver, toPay, paid, due, receipts
                ));
            }
        }

        NoDueClearance noDue = noDueClearanceRepository == null
                ? null
                : noDueClearanceRepository.findByStudentUsername(targetStudent).orElse(null);
        double totalConsolidated = semDueSum + hostelDueSum + transportDueSum
                + reregDueSum + bettermentDueSum + certDueSum + detainedDueSum + fineDueSum + otherDueSum;

        ConsolidatedDueSummary consolidated = new ConsolidatedDueSummary(
                semDueSum, hostelDueSum, transportDueSum, reregDueSum, bettermentDueSum,
                certDueSum, detainedDueSum, fineDueSum, otherDueSum, totalConsolidated,
                noDue == null ? "NOT_APPLIED" : noDue.getStatus()
        );

        return new StudentFeeDuesReport(
                targetStudent,
                student != null ? student.getName() : targetUser.getName(),
                computeStudyYear(student, "2026-27 ODD"),
                semFeeDues,
                hostelFeeDues,
                transportFeeDues,
                fineFeeDues,
                consolidated
        );
    }

    /**
     * KL ERP make_payment payment order options & DepDrop bank list for a fee head.
     */
    @GetMapping("/payment-options")
    @PreAuthorize("isAuthenticated()")
    public PaymentOrderOptionsResponse getPaymentOptions(
            @RequestParam(required = false) String feeHead,
            @RequestParam(required = false, defaultValue = "KLVZA") String campusId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        Student student = studentRepository.findByUser(actor).orElse(null);
        String resolvedFeeHead = feeHead == null || feeHead.isBlank() ? "HOSTEL" : feeHead.trim();
        return new PaymentOrderOptionsResponse(
                resolvedFeeHead,
                campusId,
                SemesterCourseRegistrationService.AVAILABLE_ACADEMIC_YEARS,
                List.of(1, 2, 3, 4),
                List.of("Odd Sem", "Even Sem", "Summer Term"),
                KlerpPortalCatalog.childItemsForFeeHead(resolvedFeeHead),
                KlerpPortalCatalog.PAYMENT_GATEWAY_BANKS,
                List.of("INR"),
                KlerpPortalCatalog.PAYMENT_STEPS,
                actor.getEmail(),
                actor.getPhone(),
                computeStudyYear(student, "2026-27 ODD")
        );
    }

    /**
     * KL ERP getchild_isvariable equivalent: returns whether amount is fixed or variable for a payment child item.
     */
    @GetMapping("/payment-options/child-amount")
    @PreAuthorize("isAuthenticated()")
    public ChildAmountQuote getChildItemQuote(
            @RequestParam Integer childId,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        KlerpPortalCatalog.FeePaymentChildItemSpec spec = KlerpPortalCatalog.findPaymentChildItem(childId);
        if (spec == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown KL ERP payment child item: " + childId);
        }
        if (!spec.variableAmount() && spec.fixedAmount() != null) {
            return new ChildAmountQuote(spec.childId(), spec.label(), false, spec.fixedAmount(), "Fixed fee schedule");
        }
        double matchedDue = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(userDetails.getUsername()).stream()
                .filter(l -> semester == null || semester.isBlank()
                        || SemesterCourseRegistrationService.matchesYearAndSemester(l.getSemester(), null, semester))
                .filter(l -> l.getFeeHead() != null && (l.getFeeHead().toUpperCase(Locale.ROOT).contains(spec.feeHeadCode())
                        || l.getFeeHead().toUpperCase(Locale.ROOT).contains(spec.label().toUpperCase(Locale.ROOT))))
                .mapToDouble(l -> Math.max(0.0, (l.getAmount() == null ? 0.0 : l.getAmount()) - (l.getPaidAmount() == null ? 0.0 : l.getPaidAmount())))
                .sum();
        return new ChildAmountQuote(
                spec.childId(),
                spec.label(),
                true,
                matchedDue,
                matchedDue > 0 ? "Prefilled from open ERP demand" : "Enter variable payable INR amount"
        );
    }

    private int computeStudyYear(Student student, String semRaw) {
        if (student == null || student.getAdmissionYear() == null) {
            return 1;
        }
        String acYear = SemesterCourseRegistrationService.parseAcademicYear(semRaw);
        int startYear = LocalDateTime.now().getYear();
        if (acYear.length() >= 4) {
            try {
                startYear = Integer.parseInt(acYear.substring(0, 4));
            } catch (NumberFormatException ignored) {}
        }
        return Math.max(1, Math.min(5, (startYear - student.getAdmissionYear()) + 1));
    }

    private String formatReceiptDetails(FeeLedger ledger, List<PaymentTransaction> capturedTxs) {
        List<String> parts = new ArrayList<>();
        for (PaymentTransaction tx : capturedTxs) {
            if (ledger.getId() != null && ledger.getId().equals(tx.getDemandId())) {
                String dt = tx.getUpdatedAt() != null ? tx.getUpdatedAt().toLocalDate().toString()
                        : (tx.getCreatedAt() != null ? tx.getCreatedAt().toLocalDate().toString() : "TODAY");
                long amtInr = tx.getAmountPaise() == null ? 0L : Math.round(tx.getAmountPaise() / 100.0);
                parts.add("Order Date:" + dt + "::Receipt No:" + tx.getReceiptNo() + "::Transaction Amount:" + amtInr);
            }
        }
        if (parts.isEmpty() && ledger.getReceiptNo() != null && !ledger.getReceiptNo().isBlank()) {
            String dt = ledger.getCreatedAt() != null ? ledger.getCreatedAt().toLocalDate().toString() : "TODAY";
            parts.add("Order Date:" + dt + "::Receipt No:" + ledger.getReceiptNo() + "::Transaction Amount:" + Math.round(ledger.getPaidAmount() == null ? 0.0 : ledger.getPaidAmount()));
        }
        return String.join(", ", parts);
    }

    @GetMapping("/fees")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public List<FeeLedger> getFees(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        var user = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        List<FeeLedger> list;
        if (user.getRole() == Role.STUDENT) {
            list = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername());
            Student student = studentRepository.findByUser(user).orElse(null);
            boolean hasOpenDemand = list.stream()
                    .anyMatch(l -> "DUE".equalsIgnoreCase(l.getStatus()) || "PARTIAL".equalsIgnoreCase(l.getStatus()));
            if (!hasOpenDemand && student != null && student.getFeeDue() != null && student.getFeeDue() > 0) {
                ledgerRepository.save(FeeLedger.builder()
                        .studentId(user.getUsername())
                        .feeHead("SEMESTER TUITION FEE")
                        .semester("2026-27 ODD")
                        .amount(student.getFeeDue())
                        .paidAmount(0.0)
                        .status("DUE")
                        .collectedBy("SYSTEM")
                        .createdAt(LocalDateTime.now())
                        .build());
                list = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername());
            }
        } else {
            list = ledgerRepository.findAll();
            if(user.getRole()==Role.ADMISSION)list=list.stream().filter(l->"ADMISSION REGISTRATION FEE".equals(l.getFeeHead())).toList();
        }
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        return list.stream()
                .peek(l -> {
                    if (l.getSemester() == null || l.getSemester().isBlank()) {
                        l.setSemester("2026-27 ODD");
                    }
                })
                .filter(l -> (allY && allS) || com.nexus.backend.academic.SemesterCourseRegistrationService
                        .matchesYearAndSemester(l.getSemester(), academicYear, semester))
                .toList();
    }

    @PostMapping("/fees/demand")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','ADMISSION')")
    public FeeLedger createDemand(@RequestBody FeeDemandRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        if(request==null || request.studentId()==null || request.feeHead()==null || request.feeHead().isBlank()
            || request.amount()==null || !Double.isFinite(request.amount()) || request.amount()<=0
            || request.semester()==null || request.semester().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Student ID, fee head, term and a positive amount are required.");
        String sem=request.semester().trim().toUpperCase(Locale.ROOT);
        if(termService!=null) termService.require(sem);
        var target=studentRepository.findByInstitutionalId(request.studentId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Student record not found."));
        var actor=userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if(!actor.isActive() || actor.isSuspended() || actor.getRole()!=Role.ADMIN&&(institutionService==null||!institutionService.managesFinanceDepartment(actor,target.getBranch()))) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Finance responsibility outside authorized department.");
        FeeLedger saved = ledgerRepository.save(FeeLedger.builder()
                .studentId(request.studentId())
                .feeHead(request.feeHead())
                .semester(sem)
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
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','ADMISSION')")
    @Transactional
    public FeeLedger payFee(
            @PathVariable Long id,
            @RequestBody FeePayRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeLedger ledger = ledgerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fee record not found."));
        var actor=userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        var target=studentRepository.findByInstitutionalId(ledger.getStudentId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Student not found."));
        if(!actor.isActive() || actor.isSuspended() || actor.getRole()!=Role.ADMIN&&(institutionService==null||!institutionService.managesFinanceDepartment(actor,target.getBranch()))) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Finance responsibility outside authorized department.");
        if(request==null || request.amount()==null || !Double.isFinite(request.amount()) ||
            request.amount()<=0 || request.amount()>ledger.getAmount()-ledger.getPaidAmount() ||
            request.receiptReference()==null || request.receiptReference().isBlank())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter the verified offline receipt reference and an amount within the outstanding balance.");
        double newPaid = ledger.getPaidAmount() + request.amount();
        ledger.setPaidAmount(Math.min(ledger.getAmount(), newPaid));
        ledger.setStatus(ledger.getPaidAmount() >= ledger.getAmount() ? "PAID" : "PARTIAL");
        ledger.setReceiptNo(request.receiptReference().trim());
        ledger.setCollectedBy(userDetails.getUsername());
        FeeLedger saved = ledgerRepository.save(ledger);

        syncStudentFeeDue(ledger.getStudentId());
        auditService.record(actor.getUsername(),actor.getRole().name(),ErpModule.FEES,"FeeLedger",String.valueOf(id),
            "RECORD_OFFLINE_PAYMENT","INFO","Recorded verified offline receipt",null,ledger.getStatus());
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

    public record FeeDemandRequest(String studentId, String feeHead, Double amount, String semester) {}
    public record FeePayRequest(Double amount,String receiptReference) {}
    public record WaiverApplyRequest(Long ledgerId, Double waiverAmount, String reason) {}
    public record FeeStructureResponse(
            String studentId,
            String semester,
            double totalAmount,
            double totalPaid,
            double totalDue,
            String clearanceStatus,
            List<FeeLedger> items,
            List<KlerpPortalCatalog.KlerpFeeHeadSpec> availableFeeHeads
    ) {}

    public record SemFeeDueRow(
            int rowNo,
            String academicYear,
            int yearOfStudy,
            String semester,
            double totalAmountWithoutConcession,
            double totalConcessionAmount,
            double toPay,
            double paid,
            double duePayment,
            String receiptDetails
    ) {}

    public record HostelFeeDueRow(
            int rowNo,
            String academicYear,
            int yearOfStudy,
            String semester,
            String campusName,
            String roomType,
            double roomRent,
            double roomRegistrationFee,
            double electricityDeposit,
            double messFee,
            double toPay,
            double paid,
            double feeWaiver,
            double duePayment,
            String receiptDetails
    ) {}

    public record TransportFeeDueRow(
            int rowNo,
            String academicYear,
            int yearOfStudy,
            String semester,
            double toPay,
            double paid,
            double feeWaiver,
            double duePayment,
            String receiptDetails
    ) {}

    public record FineFeeDueRow(
            int rowNo,
            String academicYear,
            int yearOfStudy,
            String semester,
            String toPayList,
            double paid,
            double duePayment,
            String receiptDetails
    ) {}

    public record ConsolidatedDueSummary(
            double semFeeDue,
            double hostelFeeDue,
            double transportFeeDue,
            double reregistrationFeeDue,
            double bettermentFeeDue,
            double certificationFeeDue,
            double detainedFeeDue,
            double fineDue,
            double otherFeeDue,
            double totalConsolidatedDue,
            String noDueStatus
    ) {}

    public record StudentFeeDuesReport(
            String universityId,
            String studentName,
            int currentYearOfStudy,
            List<SemFeeDueRow> semFeeDues,
            List<HostelFeeDueRow> hostelFeeDues,
            List<TransportFeeDueRow> transportFeeDues,
            List<FineFeeDueRow> fineFeeDues,
            ConsolidatedDueSummary consolidatedDueList
    ) {}

    public record PaymentOrderOptionsResponse(
            String feeHead,
            String campusId,
            List<String> academicYears,
            List<Integer> studyYears,
            List<String> semesters,
            List<KlerpPortalCatalog.FeePaymentChildItemSpec> childItems,
            List<KlerpPortalCatalog.PaymentGatewayBankSpec> banks,
            List<String> currencies,
            List<String> steps,
            String defaultEmail,
            String defaultPhone,
            int defaultStudyYear
    ) {}

    public record ChildAmountQuote(
            int childId,
            String label,
            boolean isVariable,
            double amount,
            String note
    ) {}
}
