package com.nexus.backend.finance;

import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.klerp.KlerpPortalCatalog;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/finance/razorpay")
@CrossOrigin(origins = "*")
public class RazorpayController {

    private final RazorpayService razorpayService;
    private final UserRepository userRepository;

    public RazorpayController(RazorpayService razorpayService, UserRepository userRepository) {
        this.razorpayService = razorpayService;
        this.userRepository = userRepository;
    }

    @GetMapping("/transactions")
    @PreAuthorize("isAuthenticated()")
    public List<PaymentTransaction> listTransactions(
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) String semester,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        boolean allY = academicYear == null || academicYear.isBlank() || "All Years".equalsIgnoreCase(academicYear.trim());
        boolean allS = semester == null || semester.isBlank() || "All Semesters".equalsIgnoreCase(semester.trim());
        return razorpayService.listTransactions(user).stream()
                .filter(tx -> (allY && allS) || com.nexus.backend.academic.SemesterCourseRegistrationService
                        .matchesYearAndSemester(tx.getSemester(), academicYear, semester))
                .toList();
    }

    @GetMapping("/gateway-status")
    @PreAuthorize("isAuthenticated()")
    public RazorpayService.GatewayStatus gatewayStatus() {
        return razorpayService.gatewayStatus();
    }

    @PostMapping("/create-order")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN', 'ADMISSION')")
    public RazorpayService.CreateOrderResult createOrder(
            @RequestBody CreateOrderRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return razorpayService.createOrder(request.demandId(), userDetails.getUsername());
    }

    @PostMapping("/quick-order")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    public RazorpayService.CreateOrderResult createQuickOrder(
            @RequestBody QuickOrderRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return razorpayService.createQuickOrder(request.feeHead(), request.amount(), request.semester(), userDetails.getUsername());
    }

    /**
     * KL ERP make_payment Place Order endpoint supporting child payment items, study year, bank/gateway selection, and INR verification.
     */
    @PostMapping("/place-order")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN', 'ADMISSION')")
    public Map<String, Object> placeKlerpOrder(
            @RequestBody PlaceOrderRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment order details are required.");
        }
        String currency = request.currency() == null || request.currency().isBlank() ? "INR" : request.currency().trim().toUpperCase();
        if (!"INR".equals(currency)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only INR currency is supported for KL ERP online payments.");
        }
        KlerpPortalCatalog.FeePaymentChildItemSpec childSpec = request.childId() != null
                ? KlerpPortalCatalog.findPaymentChildItem(request.childId())
                : null;
        double payable = childSpec != null && !childSpec.variableAmount() && childSpec.fixedAmount() != null
                ? childSpec.fixedAmount()
                : (request.amount() == null ? 0.0 : request.amount());
        if (payable <= 0.0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payable amount must be greater than zero.");
        }
        String resolvedHead = childSpec != null
                ? childSpec.label().toUpperCase()
                : (request.feeHead() == null || request.feeHead().isBlank() ? "OTHER FEES" : request.feeHead().trim().toUpperCase());
        String providedTerm = request.semester() == null ? "" : request.semester().trim().toUpperCase(java.util.Locale.ROOT);
        if (!providedTerm.matches("[0-9]{4}-[0-9]{2} (ODD|EVEN|SUMMER)") &&
                !List.of("ODD", "ODD SEM", "ODD SEMESTER", "EVEN", "EVEN SEM", "EVEN SEMESTER", "SUMMER", "SUMMER TERM").contains(providedTerm)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select an academic semester.");
        }
        String resolvedSem = SemesterCourseRegistrationService.resolveCanonicalSemester(request.academicYear(), request.semester());
        if (resolvedSem == null || !resolvedSem.matches("[0-9]{4}-[0-9]{2} (ODD|EVEN|SUMMER)")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a configured academic year and semester.");
        }
        RazorpayService.CreateOrderResult order = razorpayService.createQuickOrder(
                resolvedHead, payable, resolvedSem, userDetails.getUsername()
        );
        return Map.of(
                "order", order,
                "childItem", childSpec == null ? resolvedHead : childSpec.label(),
                "bankCode", request.bankCode() == null || request.bankCode().isBlank() ? "RAZORPAY" : request.bankCode().trim().toUpperCase(),
                "academicYear", SemesterCourseRegistrationService.parseAcademicYear(resolvedSem),
                "semester", SemesterCourseRegistrationService.parseSemesterTerm(resolvedSem),
                "studyYear", request.studyYear() == null ? 1 : request.studyYear(),
                "currency", currency
        );
    }

    @PostMapping("/fail")
    @PreAuthorize("isAuthenticated()")
    public PaymentTransaction failPayment(
            @RequestBody FailPaymentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return razorpayService.recordFailure(request.orderId(), request.reason(), userDetails.getUsername());
    }

    @GetMapping("/receipt/{receiptNo}")
    @PreAuthorize("isAuthenticated()")
    public PaymentTransaction getReceipt(
            @PathVariable String receiptNo,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        return razorpayService.getReceiptByNo(receiptNo, user);
    }

    @GetMapping("/verify-status")
    @PreAuthorize("isAuthenticated()")
    public List<RazorpayService.PaymentStatusVerification> verifyPaymentStatus(
            @RequestParam(required = false) String orderId,
            @RequestParam(required = false) String receiptNo,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        return razorpayService.verifyPaymentStatus(orderId, receiptNo, user);
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN', 'ADMISSION')")
    public PaymentTransaction verifyPayment(
            @RequestBody VerifyPaymentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return razorpayService.verifyAndCapture(
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature(),
                userDetails.getUsername()
        );
    }

    @PostMapping("/simulate-signature")
    @PreAuthorize("isAuthenticated()")
    public Map<String, String> simulateDevSignature(@RequestBody SimulateRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        String signature = razorpayService.simulateDevSignature(request.orderId(), request.paymentId(), userDetails.getUsername());
        return Map.of("razorpaySignature", signature);
    }

    @PostMapping("/webhook")
    public Map<String, Object> webhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature
    ) {
        PaymentTransaction tx = razorpayService.handleWebhook(rawPayload, signature);
        return Map.of("processed", tx != null, "status", tx != null ? tx.getStatus() : "IGNORED");
    }

    @PostMapping("/refund")
    @PreAuthorize("hasRole('ADMIN')")
    @RequirePermission(module = ErpModule.FEES, action = PermissionAction.APPROVE)
    public PaymentTransaction initiateRefund(
            @RequestBody RefundRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return razorpayService.initiateRefund(request.transactionId(), request.reason(), userDetails.getUsername());
    }

    public record CreateOrderRequest(Long demandId) {}
    public record QuickOrderRequest(String feeHead, Double amount, String semester) {}
    public record PlaceOrderRequest(
            String feeHead,
            Integer childId,
            String academicYear,
            Integer studyYear,
            String semester,
            String email,
            String phone,
            String currency,
            Double amount,
            String bankCode
    ) {}
    public record FailPaymentRequest(String orderId, String reason) {}
    public record VerifyPaymentRequest(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {}
    public record SimulateRequest(String orderId, String paymentId) {}
    public record RefundRequest(Long transactionId, String reason) {}
}
