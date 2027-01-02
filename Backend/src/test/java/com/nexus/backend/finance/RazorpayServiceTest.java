package com.nexus.backend.finance;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.academic.AcademicTerm;
import com.nexus.backend.academic.AcademicTermRepository;
import com.nexus.backend.klerp.NoDueClearanceRepository;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.json.JSONObject;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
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
        ReflectionTestUtils.setField(service, "activeProfiles", "local-preview");
        AcademicTermRepository terms = mock(AcademicTermRepository.class);
        when(terms.findById("2026-27 ODD")).thenReturn(Optional.of(AcademicTerm.builder().code("2026-27 ODD").state(AcademicTerm.State.CONFIGURED).build()));
        ReflectionTestUtils.setField(service, "academicTerms", terms);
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
        FeeLedger assessed = FeeLedger.builder().id(100L).studentId("26000019999")
                .semester("2026-27 ODD").feeHead("EXAM FEE").amount(2500.0).paidAmount(0.0).status("DUE").build();
        when(ledgerRepo.lockById(100L)).thenReturn(Optional.of(assessed));
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(assessed));
        when(txRepo.save(any(PaymentTransaction.class))).thenAnswer(inv -> {
            PaymentTransaction t = inv.getArgument(0);
            if (t.getId() == null) t.setId(50L);
            return t;
        });

        RazorpayService service = buildService(ledgerRepo, txRepo, studentRepo, userRepo);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.createQuickOrder("EXAM FEE", 2500.0, "26000019999")).getStatusCode());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.createQuickOrder("EXAM FEE", 2500.0, "2026-27 EVEN", "26000019999")).getStatusCode());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.createQuickOrder("EXAM FEE", 1.0, "2026-27 ODD", "26000019999")).getStatusCode());
        var order = service.createQuickOrder("EXAM FEE", 2500.0, "2026-27 ODD", "26000019999");
        verify(ledgerRepo, never()).save(any());
        assertTrue(order.devStubMode());
        assertEquals(250000L, order.amountPaise());

        PaymentTransaction created = PaymentTransaction.builder()
                .id(50L).demandId(100L).studentUsername("26000019999").feeHead("EXAM FEE")
                .razorpayOrderId(order.orderId()).amountPaise(250000L).currency("INR")
                .receiptNo(order.receiptNo()).status("CREATED").build();
        when(txRepo.findByRazorpayOrderId(order.orderId())).thenReturn(Optional.of(created));
        when(txRepo.lockByRazorpayOrderId(order.orderId())).thenReturn(Optional.of(created));
        String sig = service.simulateDevSignature(order.orderId(), "pay_test_123", "26000019999");

        PaymentTransaction captured = service.verifyAndCapture(order.orderId(), "pay_test_123", sig, "26000019999");
        assertEquals("CAPTURED", captured.getStatus());
        assertEquals("pay_test_123", captured.getRazorpayPaymentId());
        assertEquals("PAID", assessed.getStatus());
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

    @Test
    void cloudCannotUsePlaceholderPaymentSimulation() {
        FeeLedgerRepository ledger = mock(FeeLedgerRepository.class);
        RazorpayService service = buildService(ledger, mock(PaymentTransactionRepository.class),
                mock(StudentRepository.class), mock(UserRepository.class));
        ReflectionTestUtils.setField(service, "activeProfiles", "cloud");
        assertFalse(service.gatewayStatus().enabled());
        assertFalse(service.isDevStubMode());
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, assertThrows(ResponseStatusException.class,
                () -> service.createQuickOrder("EXAM FEE", 100.0, "student")).getStatusCode());
        verifyNoInteractions(ledger);
    }

    @Test
    void validSignatureAloneCannotClearFeeWithoutMatchingCapturedPayment() throws Exception {
        FeeLedgerRepository ledger = mock(FeeLedgerRepository.class);
        PaymentTransactionRepository transactions = mock(PaymentTransactionRepository.class);
        UserRepository users = mock(UserRepository.class);
        when(users.findByUsername("student")).thenReturn(Optional.of(User.builder().username("student").role(Role.STUDENT).active(true).build()));
        RazorpayService service = spy(buildService(ledger, transactions, mock(StudentRepository.class), users));
        ReflectionTestUtils.setField(service, "activeProfiles", "cloud");
        ReflectionTestUtils.setField(service, "keyId", "rzp_test_synthetic_fixture");
        ReflectionTestUtils.setField(service, "keySecret", "mock-signing-secret-used-only-by-test");
        PaymentTransaction tx = PaymentTransaction.builder().id(1L).demandId(2L).studentUsername("student")
                .razorpayOrderId("order_mock").feeHead("EXAM FEE").amountPaise(10000L).currency("INR").status("CREATED").build();
        when(transactions.lockByRazorpayOrderId("order_mock")).thenReturn(Optional.of(tx));
        when(transactions.save(any(PaymentTransaction.class))).thenAnswer(inv -> inv.getArgument(0));
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("mock-signing-secret-used-only-by-test".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String signature = HexFormat.of().formatHex(mac.doFinal("order_mock|pay_mock".getBytes(StandardCharsets.UTF_8)));
        JSONObject response = new JSONObject().put("id", "pay_mock").put("order_id", "order_mock")
                .put("amount", 10000).put("currency", "INR").put("status", "authorized");
        doReturn(response).when(service).fetchProviderPayment("pay_mock");
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.verifyAndCapture("order_mock", "pay_mock", "invalid", "student")).getStatusCode());
        verify(service, never()).fetchProviderPayment(anyString());
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.verifyAndCapture("order_mock", "pay_mock", signature, "student")).getStatusCode());
        assertEquals("CREATED", tx.getStatus());
        response.put("status", "captured").put("amount", 9999);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.verifyAndCapture("order_mock", "pay_mock", signature, "student")).getStatusCode());
        assertEquals("CREATED", tx.getStatus());
        response.put("amount", 10000);
        assertEquals("TEST_CAPTURED", service.verifyAndCapture("order_mock", "pay_mock", signature, "student").getStatus());
        // A repeated callback is idempotent. No test payment can touch the real fee ledger.
        assertEquals("TEST_CAPTURED", service.verifyAndCapture("order_mock", "pay_mock", signature, "student").getStatus());
        verify(transactions, times(1)).save(tx);
        verifyNoInteractions(ledger);
    }
}
