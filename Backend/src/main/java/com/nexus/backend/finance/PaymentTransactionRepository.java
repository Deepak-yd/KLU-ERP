package com.nexus.backend.finance;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByRazorpayOrderId(String razorpayOrderId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from PaymentTransaction t where t.razorpayOrderId = :orderId")
    Optional<PaymentTransaction> lockByRazorpayOrderId(@Param("orderId") String orderId);
    Optional<PaymentTransaction> findFirstByDemandIdAndStatusInOrderByCreatedAtDesc(Long demandId, List<String> statuses);
    List<PaymentTransaction> findByStudentUsernameOrderByCreatedAtDesc(String studentUsername);
    List<PaymentTransaction> findAllByOrderByCreatedAtDesc();
}
