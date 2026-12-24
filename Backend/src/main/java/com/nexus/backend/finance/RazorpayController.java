package com.nexus.backend.finance;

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
    public List<PaymentTransaction> listTransactions(@AuthenticationPrincipal UserDetails userDetails) {
        User user = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
        return razorpayService.listTransactions(user);
    }

    @PostMapping("/create-order")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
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
        return razorpayService.createQuickOrder(request.feeHead(), request.amount(), userDetails.getUsername());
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

    @PostMapping("/verify")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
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
    public Map<String, String> simulateDevSignature(@RequestBody SimulateRequest request) {
        String signature = razorpayService.simulateDevSignature(request.orderId(), request.paymentId());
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
    public record QuickOrderRequest(String feeHead, Double amount) {}
    public record FailPaymentRequest(String orderId, String reason) {}
    public record VerifyPaymentRequest(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {}
    public record SimulateRequest(String orderId, String paymentId) {}
    public record RefundRequest(Long transactionId, String reason) {}
}
