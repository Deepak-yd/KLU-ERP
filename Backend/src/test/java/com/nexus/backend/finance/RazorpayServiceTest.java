package com.nexus.backend.finance;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.klerp.NoDueClearanceRepository;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RazorpayServiceTest {

    private RazorpayService buildService(
            FeeLedgerRepository ledgerRepo,
            PaymentTransactionRepository txRepo,
            StudentRepository studentRepo,
            UserRepository userRepo
    ) {
        RazorpayService service = new RazorpayService(
                ledgerRepo,
                txRepo,
                studentRepo,
                userRepo,
                mock(NoDueClearanceRepository.class),
                mock(SegregationOfDutyService.class),
                mock(AuditService.class),
                mock(EventBusService.class)
        );
        ReflectionTestUtils.setField(service, "stubEnabled", true);
        ReflectionTestUtils.setField(service, "keyId", "rzp_test_NexusErp2026");
        ReflectionTestUtils.setField(service, "keySecret", "nexus_razorpay_test_secret_key_2026");
        ReflectionTestUtils.setField(service, "webhookSecret", "nexus_webhook_secret_2026");
        return service;
    }

    @Test
    void quickOrderVerifyAndFailureFlowWorkCleanly() {
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        PaymentTransactionRepository txRepo = mock(PaymentTransactionRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        User studentUser = User.builder().id(1L).username("26000019999").name("Aarav").role(Role.STUDENT).active(true).build();
        Student student = Student.builder().id(5L).institutionalId("26000019999").user(studentUser).feeDue(2500.0).build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(studentRepo.findByInstitutionalId("26000019999")).thenReturn(Optional.of(student));
        when(ledgerRepo.save(any(FeeLedger.class))).thenAnswer(inv -> {
            FeeLedger l = inv.getArgument(0);
            if (l.getId() == null) l.setId(100L);
            return l;
        });
        when(ledgerRepo.findById(100L)).thenReturn(Optional.of(FeeLedger.builder()
                .id(100L).studentId("26000019999").feeHead("EXAM FEE").amount(2500.0).paidAmount(0.0).status("DUE").build()));
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of());
        when(txRepo.save(any(PaymentTransaction.class))).thenAnswer(inv -> {
            PaymentTransaction t = inv.getArgument(0);
            if (t.getId() == null) t.setId(50L);
            return t;
        });

        RazorpayService service = buildService(ledgerRepo, txRepo, studentRepo, userRepo);
        var order = service.createQuickOrder("EXAM FEE", 2500.0, "26000019999");
        assertTrue(order.devStubMode());
        assertEquals(250000L, order.amountPaise());

        String sig = service.simulateDevSignature(order.orderId(), "pay_test_123");
        PaymentTransaction created = PaymentTransaction.builder()
                .id(50L).demandId(100L).studentUsername("26000019999").feeHead("EXAM FEE")
                .razorpayOrderId(order.orderId()).amountPaise(250000L).currency("INR")
                .receiptNo(order.receiptNo()).status("CREATED").build();
        when(txRepo.findByRazorpayOrderId(order.orderId())).thenReturn(Optional.of(created));

        PaymentTransaction captured = service.verifyAndCapture(order.orderId(), "pay_test_123", sig, "26000019999");
        assertEquals("CAPTURED", captured.getStatus());
        assertEquals("pay_test_123", captured.getRazorpayPaymentId());
    }

    @Test
    void suspendedUserCannotInitiateRazorpayOrder() {
        UserRepository userRepo = mock(UserRepository.class);
        User suspended = User.builder().id(9L).username("2400039999").role(Role.STUDENT).suspended(true).build();
        when(userRepo.findByUsername("2400039999")).thenReturn(Optional.of(suspended));

        RazorpayService service = buildService(
                mock(FeeLedgerRepository.class),
                mock(PaymentTransactionRepository.class),
                mock(StudentRepository.class),
                userRepo
        );

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.createQuickOrder("HOSTEL FEE", 1000.0, "2400039999"));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }
}
