package com.nexus.backend.finance;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "demand_id", nullable = false)
    private Long demandId;

    @Column(name = "student_username", nullable = false, length = 64)
    private String studentUsername;

    @Column(name = "fee_head", nullable = false, length = 128)
    private String feeHead;

    @Column(length = 64)
    private String semester;

    @Column(name = "razorpay_order_id", nullable = false, unique = true, length = 64)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", nullable = false, length = 64)
    private String razorpayPaymentId;

    @Column(name = "razorpay_signature", nullable = false, length = 128)
    private String razorpaySignature;

    @Column(name = "amount_paise", nullable = false)
    private Long amountPaise;

    @Column(nullable = false, length = 8)
    private String currency;

    @Column(name = "receipt_no", nullable = false, length = 64)
    private String receiptNo;

    @Column(nullable = false, length = 24)
    private String status; // CREATED, CAPTURED, FAILED, REFUNDED

    @Column(name = "gst_receipt_url", nullable = false, length = 256)
    private String gstReceiptUrl;

    @Column(name = "refund_id", nullable = false, length = 64)
    private String refundId;

    @Column(name = "collected_by", nullable = false, length = 64)
    private String collectedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
