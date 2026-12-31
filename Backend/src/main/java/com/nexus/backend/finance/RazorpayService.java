package com.nexus.backend.finance;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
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
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.Refund;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class RazorpayService {

    private final FeeLedgerRepository ledgerRepository;
    private final PaymentTransactionRepository txRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final NoDueClearanceRepository noDueRepository;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    @Value("${razorpay.key.id:rzp_test_NexusErp2026}")
    private String keyId;

    @Value("${razorpay.key.secret:nexus_razorpay_test_secret_key_2026}")
    private String keySecret;

    @Value("${razorpay.webhook.secret:nexus_webhook_secret_2026}")
    private String webhookSecret;

    @Value("${app.payment.stub-enabled:false}")
    private boolean stubEnabled;

    public RazorpayService(
            FeeLedgerRepository ledgerRepository,
            PaymentTransactionRepository txRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            NoDueClearanceRepository noDueRepository,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.ledgerRepository = ledgerRepository;
        this.txRepository = txRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.noDueRepository = noDueRepository;
        this.sodService = sodService;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    public boolean isDevStubMode() {
        return stubEnabled && keyId != null && keyId.startsWith("rzp_test_NexusErp");
    }

    private void assertGatewayConfigured() {
        if (isDevStubMode()) return;
        if (keyId==null || keyId.isBlank() || keyId.startsWith("rzp_test_NexusErp") || keySecret==null ||
            keySecret.isBlank() || keySecret.equals("nexus_razorpay_test_secret_key_2026"))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Payment gateway is not configured.");
    }

    @Transactional
    public CreateOrderResult createOrder(Long demandId, String actorUsername) {
        return createOrderForPayer(demandId, actorUsername, null, null);
    }

    @Transactional
    public CreateOrderResult createOrderForPayer(
            Long demandId,
            String actorUsername,
            String prefillNameOverride,
            String prefillEmailOverride
    ) {
        assertGatewayConfigured();
        User actor = assertActorNotSuspended(actorUsername);
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        FeeLedger demand = ledgerRepository.findById(demandId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fee demand not found."));

        if(actor!=null&&actor.getRole()==Role.ADMISSION&&!("ADMISSION REGISTRATION FEE".equals(demand.getFeeHead())&&demand.getStudentId().startsWith("ADM-APP-")))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admission officers may only collect approved admission registration fees.");
        if (actor != null && actor.getRole() == Role.STUDENT
                && !actor.getUsername().equalsIgnoreCase(demand.getStudentId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Students can only initiate payment for their own fee demands.");
        }

        double dueInr = Math.max(0.0, demand.getAmount() - demand.getPaidAmount());
        if (dueInr <= 0.0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee demand #" + demandId + " is already settled.");
        }

        long amountPaise = Math.round(dueInr * 100.0);
        String receiptNo = "RCP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        String orderId;

        if (isDevStubMode()) {
            orderId = "order_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        } else {
            try {
                RazorpayClient client = new RazorpayClient(keyId, keySecret);
                JSONObject req = new JSONObject();
                req.put("amount", amountPaise);
                req.put("currency", "INR");
                req.put("receipt", receiptNo);
                Order order = client.orders.create(req);
                orderId = order.get("id");
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay order creation failed: " + ex.getMessage());
            }
        }

        LocalDateTime now = LocalDateTime.now();
        String sem = (demand.getSemester() == null || demand.getSemester().isBlank()) ? "2026-27 ODD" : demand.getSemester();
        PaymentTransaction tx = txRepository.save(PaymentTransaction.builder()
                .demandId(demand.getId())
                .studentUsername(demand.getStudentId())
                .feeHead(demand.getFeeHead())
                .semester(sem)
                .razorpayOrderId(orderId)
                .razorpayPaymentId("PENDING")
                .razorpaySignature("PENDING")
                .amountPaise(amountPaise)
                .currency("INR")
                .receiptNo(receiptNo)
                .status("CREATED")
                .gstReceiptUrl("/api/finance/razorpay/receipt/" + receiptNo)
                .refundId("NONE")
                .collectedBy(actorUsername)
                .createdAt(now)
                .updatedAt(now)
                .build());

        User studentUser = userRepository.findByUsername(demand.getStudentId()).orElse(null);
        String prefillName = (prefillNameOverride != null && !prefillNameOverride.isBlank())
                ? prefillNameOverride.trim()
                : (studentUser != null && studentUser.getName() != null ? studentUser.getName() : demand.getStudentId());
        String prefillEmail = (prefillEmailOverride != null && !prefillEmailOverride.isBlank())
                ? prefillEmailOverride.trim()
                : (studentUser != null && studentUser.getEmail() != null ? studentUser.getEmail() : demand.getStudentId() + "@klu.edu.in");

        return new CreateOrderResult(
                tx.getId(),
                keyId,
                isDevStubMode(),
                orderId,
                amountPaise,
                "INR",
                receiptNo,
                demand.getId(),
                demand.getFeeHead(),
                prefillName,
                prefillEmail
        );
    }

    @Transactional
    public CreateOrderResult createQuickOrder(String feeHead, Double amount, String actorUsername) {
        return createQuickOrder(feeHead, amount, null, actorUsername);
    }

    @Transactional
    public CreateOrderResult createQuickOrder(String feeHead, Double amount, String semester, String actorUsername) {
        assertActorNotSuspended(actorUsername);
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        if (feeHead == null || feeHead.isBlank() || amount == null || amount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fee head and a positive INR amount are required.");
        }
        String sem = (semester == null || semester.isBlank()) ? "2026-27 ODD" : semester.trim().toUpperCase();
        FeeLedger demand = ledgerRepository.save(FeeLedger.builder()
                .studentId(actorUsername)
                .feeHead(feeHead.trim().toUpperCase())
                .semester(sem)
                .amount(amount)
                .paidAmount(0.0)
                .status("DUE")
                .collectedBy(actorUsername)
                .createdAt(LocalDateTime.now())
                .build());
        syncStudentFeeDueAndNoDue(actorUsername);
        return createOrder(demand.getId(), actorUsername);
    }

    @Transactional
    public PaymentTransaction verifyAndCapture(
            String orderId,
            String paymentId,
            String signature,
            String actorUsername
    ) {
        assertGatewayConfigured();
        User actor = assertActorNotSuspended(actorUsername);
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        PaymentTransaction tx = txRepository.findByRazorpayOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Razorpay order not found."));

        assertTransactionAccess(actor,tx);

        if ("CAPTURED".equals(tx.getStatus())) {
            return tx;
        }

        String expectedSig = hmacSha256(orderId + "|" + paymentId, keySecret);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                (signature == null ? "" : signature).getBytes(StandardCharsets.UTF_8))) {
            tx.setStatus("FAILED");
            tx.setUpdatedAt(LocalDateTime.now());
            txRepository.save(tx);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay HMAC-SHA256 payment signature.");
        }

        return captureTransaction(tx, paymentId, signature, actorUsername);
    }

    @Transactional
    public PaymentTransaction recordFailure(String orderId, String reason, String actorUsername) {
        User actor=assertActorNotSuspended(actorUsername);
        PaymentTransaction tx = txRepository.findByRazorpayOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Razorpay order not found."));
        assertTransactionAccess(actor,tx);
        if ("CAPTURED".equals(tx.getStatus())) {
            return tx;
        }
        tx.setStatus("FAILED");
        tx.setUpdatedAt(LocalDateTime.now());
        PaymentTransaction saved = txRepository.save(tx);
        auditService.record(actorUsername, "FINANCE", ErpModule.FEES,
                "PaymentTransaction", String.valueOf(saved.getId()), "RAZORPAY_FAILED", "WARNING",
                reason == null ? "Checkout cancelled or failed" : reason, "CREATED", "FAILED");
        return saved;
    }

    public PaymentTransaction getReceiptByNo(String receiptNo, User actor) {
        PaymentTransaction tx = txRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(t -> receiptNo.equalsIgnoreCase(t.getReceiptNo()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Receipt not found."));
        assertTransactionAccess(actor,tx);
        return tx;
    }

    public String simulateDevSignature(String orderId, String paymentId) {
        if (!isDevStubMode()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Test signature simulation disabled in live mode.");
        }
        return hmacSha256(orderId + "|" + paymentId, keySecret);
    }

    @Transactional
    public PaymentTransaction handleWebhook(String rawPayload, String webhookSignature) {
        assertGatewayConfigured();
        if(!isDevStubMode() && (webhookSecret==null || webhookSecret.isBlank() || webhookSecret.equals("nexus_webhook_secret_2026")))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Payment webhook is not configured.");
        String expected = hmacSha256(rawPayload, webhookSecret);
        if (!MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                (webhookSignature == null ? "" : webhookSignature).getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Razorpay webhook signature.");
        }

        JSONObject json = new JSONObject(rawPayload);
        String event = json.optString("event", "");
        JSONObject paymentEntity = json.optJSONObject("payload") != null
                && json.getJSONObject("payload").optJSONObject("payment") != null
                ? json.getJSONObject("payload").getJSONObject("payment").optJSONObject("entity")
                : null;

        if (paymentEntity == null) {
            return null;
        }

        String orderId = paymentEntity.optString("order_id", "");
        String paymentId = paymentEntity.optString("id", "pay_webhook");
        PaymentTransaction tx = txRepository.findByRazorpayOrderId(orderId).orElse(null);
        if (tx == null) {
            return null;
        }

        if ("payment.captured".equals(event) && !"CAPTURED".equals(tx.getStatus())) {
            return captureTransaction(tx, paymentId, "WEBHOOK_VERIFIED", tx.getCollectedBy());
        } else if ("payment.failed".equals(event) && !"CAPTURED".equals(tx.getStatus())) {
            tx.setStatus("FAILED");
            tx.setUpdatedAt(LocalDateTime.now());
            return txRepository.save(tx);
        } else if ("refund.processed".equals(event)) {
            tx.setStatus("REFUNDED");
            tx.setUpdatedAt(LocalDateTime.now());
            return txRepository.save(tx);
        }
        return tx;
    }

    @Transactional
    public PaymentTransaction initiateRefund(Long transactionId, String reason, String actorUsername) {
        sodService.assertPeriodOpen(ErpModule.FEES, "CURRENT");
        PaymentTransaction tx = txRepository.findById(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transaction not found."));
        sodService.assertDistinctFeeActors(tx.getCollectedBy(), actorUsername);

        if (!"CAPTURED".equals(tx.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only CAPTURED transactions can be refunded.");
        }

        String refundId;
        if (isDevStubMode()) {
            refundId = "rfnd_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        } else {
            try {
                RazorpayClient client = new RazorpayClient(keyId, keySecret);
                JSONObject req = new JSONObject();
                req.put("amount", tx.getAmountPaise());
                req.put("notes", new JSONObject().put("reason", reason == null ? "W6 Fee Refund" : reason));
                Refund refund = client.payments.refund(tx.getRazorpayPaymentId(), req);
                refundId = refund.get("id");
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay refund failed: " + ex.getMessage());
            }
        }

        tx.setRefundId(refundId);
        tx.setStatus("REFUNDED");
        tx.setUpdatedAt(LocalDateTime.now());
        PaymentTransaction savedTx = txRepository.save(tx);

        FeeLedger ledger = ledgerRepository.findById(tx.getDemandId()).orElse(null);
        if (ledger != null) {
            ledger.setPaidAmount(0.0);
            ledger.setStatus("REFUNDED");
            ledgerRepository.save(ledger);
            syncStudentFeeDueAndNoDue(ledger.getStudentId());
        }

        auditService.record(actorUsername, "ADMIN", ErpModule.FEES,
                "PaymentTransaction", String.valueOf(tx.getId()), "RAZORPAY_REFUND_W6", "WARNING",
                reason == null ? "W6 refund" : reason, "CAPTURED", "REFUNDED (" + refundId + ")");

        return savedTx;
    }

    public List<PaymentTransaction> listTransactions(User user) {
        if (user.getRole() == Role.STUDENT) {
            return txRepository.findByStudentUsernameOrderByCreatedAtDesc(user.getUsername());
        }
        if(user.getRole()==Role.ADMISSION)
            return txRepository.findAllByOrderByCreatedAtDesc().stream().filter(t->"ADMISSION REGISTRATION FEE".equals(t.getFeeHead())).toList();
        if(user.getRole()!=Role.ADMIN)throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Payment transactions require finance authorization.");
        return txRepository.findAllByOrderByCreatedAtDesc();
    }

    private void assertTransactionAccess(User actor,PaymentTransaction tx){
        if(actor==null)return;
        if(actor.getRole()==Role.ADMIN)return;
        if(actor.getRole()==Role.ADMISSION&&"ADMISSION REGISTRATION FEE".equals(tx.getFeeHead()))return;
        if(actor.getRole()==Role.STUDENT&&actor.getUsername().equalsIgnoreCase(tx.getStudentUsername()))return;
        throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Access denied to this payment transaction.");
    }

    @Transactional(readOnly = true)
    public List<PaymentStatusVerification> verifyPaymentStatus(String orderId, String receiptNo, User actor) {
        List<PaymentTransaction> candidates = listTransactions(actor);
        return candidates.stream()
                .filter(tx -> orderId == null || orderId.isBlank() || orderId.equalsIgnoreCase(tx.getRazorpayOrderId()))
                .filter(tx -> receiptNo == null || receiptNo.isBlank() || receiptNo.equalsIgnoreCase(tx.getReceiptNo()))
                .map(tx -> {
                    FeeLedger ledger = tx.getDemandId() == null ? null : ledgerRepository.findById(tx.getDemandId()).orElse(null);
                    boolean erpSynced = "CAPTURED".equalsIgnoreCase(tx.getStatus())
                            && (ledger == null || "PAID".equalsIgnoreCase(ledger.getStatus()) || "PARTIAL".equalsIgnoreCase(ledger.getStatus()));
                    return new PaymentStatusVerification(
                            tx.getRazorpayOrderId(),
                            tx.getReceiptNo(),
                            tx.getStudentUsername(),
                            tx.getFeeHead(),
                            tx.getSemester(),
                            tx.getAmountPaise() == null ? 0.0 : tx.getAmountPaise() / 100.0,
                            tx.getStatus(),
                            ledger != null ? ledger.getStatus() : "UNLINKED",
                            ledger != null && ledger.getPaidAmount() != null ? ledger.getPaidAmount() : 0.0,
                            erpSynced,
                            tx.getGstReceiptUrl(),
                            tx.getUpdatedAt() == null ? null : tx.getUpdatedAt().toString()
                    );
                })
                .toList();
    }

    private PaymentTransaction captureTransaction(
            PaymentTransaction tx,
            String paymentId,
            String signature,
            String actorUsername
    ) {
        tx.setRazorpayPaymentId(paymentId);
        tx.setRazorpaySignature(signature);
        tx.setStatus("CAPTURED");
        tx.setCollectedBy(actorUsername);
        tx.setUpdatedAt(LocalDateTime.now());
        PaymentTransaction savedTx = txRepository.save(tx);

        FeeLedger ledger = ledgerRepository.findById(tx.getDemandId()).orElse(null);
        if (ledger != null) {
            double paidInr = tx.getAmountPaise() / 100.0;
            ledger.setPaidAmount(Math.min(ledger.getAmount(), ledger.getPaidAmount() + paidInr));
            ledger.setStatus(ledger.getPaidAmount() >= ledger.getAmount() ? "PAID" : "PARTIAL");
            ledger.setReceiptNo(tx.getReceiptNo());
            ledger.setCollectedBy(actorUsername);
            ledgerRepository.save(ledger);
            syncStudentFeeDueAndNoDue(ledger.getStudentId());
        }

        auditService.record(actorUsername, "FINANCE", ErpModule.FEES,
                "PaymentTransaction", String.valueOf(savedTx.getId()), "RAZORPAY_CAPTURE", "INFO",
                "Captured Razorpay order " + tx.getRazorpayOrderId(), "CREATED", "CAPTURED");

        eventBusService.publish(DomainEventType.FEE_PAYMENT_RECEIVED, ErpModule.FEES,
                "STUDENT_RECORDS,ACCOUNTS_BUDGET,EXAMINATION,NODUE", tx.getReceiptNo(),
                "{\"studentUsername\":\"" + tx.getStudentUsername() + "\",\"orderId\":\"" + tx.getRazorpayOrderId() + "\",\"amountPaise\":" + tx.getAmountPaise() + "}");

        return savedTx;
    }

    private User assertActorNotSuspended(String username) {
        if (username == null) return null;
        User actor = userRepository.findByUsername(username).orElse(null);
        if (actor != null && actor.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot initiate payments.");
        }
        return actor;
    }

    private void syncStudentFeeDueAndNoDue(String studentId) {
        List<FeeLedger> ledgers = ledgerRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        double due = ledgers.stream()
                .mapToDouble(l -> Math.max(0.0, l.getAmount() - l.getPaidAmount()))
                .sum();

        Student student = studentRepository.findByInstitutionalId(studentId)
                .or(() -> userRepository.findByUsername(studentId).flatMap(studentRepository::findByUser))
                .orElse(null);
        if (student != null) {
            student.setFeeDue(due);
            studentRepository.save(student);
        }

        if (due <= 0.0) {
            NoDueClearance noDue = noDueRepository.findByStudentUsername(studentId).orElse(null);
            if (noDue == null && student != null && student.getInstitutionalId() != null) {
                noDue = noDueRepository.findByStudentUsername(student.getInstitutionalId()).orElse(null);
            }
            if (noDue != null) {
                noDue.setAccountsCleared(true);
                boolean allCleared = noDue.isLibraryCleared() && noDue.isHostelCleared()
                        && noDue.isAccountsCleared() && noDue.isTransportCleared()
                        && noDue.isStoreCleared() && noDue.isDepartmentCleared();
                noDue.setStatus(allCleared ? "CLEARED" : "PARTIAL");
                noDue.setUpdatedAt(LocalDateTime.now());
                noDueRepository.save(noDue);
            }
        }
    }

    private static String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC-SHA256 error", ex);
        }
    }

    public record PaymentStatusVerification(
            String orderId,
            String receiptNo,
            String studentUsername,
            String feeHead,
            String semester,
            double amountInr,
            String gatewayStatus,
            String erpLedgerStatus,
            double erpPaidAmount,
            boolean erpSynced,
            String gstReceiptUrl,
            String updatedAt
    ) {}

    @Transactional(readOnly=true)
    public CreateOrderResult describeOrder(String orderId,String name,String email){
        assertGatewayConfigured();
        PaymentTransaction tx=txRepository.findByRazorpayOrderId(orderId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Payment order not found."));
        if(!List.of("CREATED","FAILED").contains(tx.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Order is not pending checkout; verify capture and finalize instead.");
        return new CreateOrderResult(tx.getId(),keyId,isDevStubMode(),tx.getRazorpayOrderId(),tx.getAmountPaise(),tx.getCurrency(),tx.getReceiptNo(),tx.getDemandId(),tx.getFeeHead(),name,email);
    }

    public record CreateOrderResult(
            Long transactionId,
            String keyId,
            boolean devStubMode,
            String orderId,
            Long amountPaise,
            String currency,
            String receiptNo,
            Long demandId,
            String feeHead,
            String prefillName,
            String prefillEmail
    ) {}
}
