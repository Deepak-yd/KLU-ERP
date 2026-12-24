package com.nexus.backend.finance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByRazorpayOrderId(String razorpayOrderId);
    List<PaymentTransaction> findByStudentUsernameOrderByCreatedAtDesc(String studentUsername);
    List<PaymentTransaction> findAllByOrderByCreatedAtDesc();
}
