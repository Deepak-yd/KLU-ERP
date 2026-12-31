package com.nexus.backend.admissions;

import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.*;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.*;
import com.nexus.backend.service.StudentOnboardingService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AdmissionAndOnboardingServiceTest {

    @Test
    void fullAdmissionPaymentGeneratesFirstComeIdAndSingleUseOnboardingExpiresAfterSubmit() throws Exception {
        AdmissionApplicationRepository appRepo = mock(AdmissionApplicationRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        UserExtendedProfileRepository extendedRepo = mock(UserExtendedProfileRepository.class);
        StudentOnboardingTokenRepository tokenRepo = mock(StudentOnboardingTokenRepository.class);
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        PaymentTransactionRepository txRepo = mock(PaymentTransactionRepository.class);
        InstitutionalIdService idService = mock(InstitutionalIdService.class);
        RazorpayService razorpayService = mock(RazorpayService.class);
        AccessPackageService pkgService = mock(AccessPackageService.class);
        AuditService auditService = mock(AuditService.class);
        EventBusService eventBusService = mock(EventBusService.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();

        Map<Long, AdmissionApplication> apps = new LinkedHashMap<>();
        Map<Long, FeeLedger> ledgers = new LinkedHashMap<>();
        Map<String, PaymentTransaction> txByOrder = new LinkedHashMap<>();
        Map<Long, User> usersById = new LinkedHashMap<>();
        Map<String, User> usersByUsername = new LinkedHashMap<>();
        Map<Long, UserExtendedProfile> profilesByUser = new LinkedHashMap<>();
        List<StudentOnboardingToken> tokens = new ArrayList<>();
        AtomicLong seqId = new AtomicLong(1);
        AtomicInteger cseCounter = new AtomicInteger(0);
        AtomicInteger iotCounter = new AtomicInteger(0);

        AccessPackage studentPkg = AccessPackage.builder()
                .id(2L).code("STUDENT_PACKAGE").name("Student Package").targetRole(Role.STUDENT).build();
        when(pkgService.getDefaultPackageForRole(Role.STUDENT)).thenReturn(studentPkg);

        when(idService.isSupportedDepartment(anyString())).thenReturn(true);
        when(idService.nextStudentId(anyInt(), eq("Computer Science")))
                .thenAnswer(inv -> String.format("%02d00001%04d", (int) inv.getArgument(0) % 100, cseCounter.incrementAndGet()));
        when(idService.nextStudentId(anyInt(), eq("Internet of Things (IoT)")))
                .thenAnswer(inv -> String.format("%02d00002%04d", (int) inv.getArgument(0) % 100, iotCounter.incrementAndGet()));

        when(appRepo.save(any(AdmissionApplication.class))).thenAnswer(inv -> {
            AdmissionApplication a = inv.getArgument(0);
            if (a.getId() == null) a.setId(seqId.getAndIncrement());
            apps.put(a.getId(), a);
            return a;
        });
        when(appRepo.findById(anyLong())).thenAnswer(inv -> Optional.ofNullable(apps.get(inv.getArgument(0))));
        when(appRepo.lockById(anyLong())).thenAnswer(inv -> Optional.ofNullable(apps.get(inv.getArgument(0))));
        when(appRepo.findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(anyString())).thenAnswer(inv -> {
            String target = inv.getArgument(0);
            return apps.values().stream()
                    .filter(a -> target.equalsIgnoreCase(a.getEnrolledStudentId()))
                    .findFirst();
        });

        when(ledgerRepo.save(any(FeeLedger.class))).thenAnswer(inv -> {
            FeeLedger l = inv.getArgument(0);
            if (l.getId() == null) l.setId(seqId.getAndIncrement());
            ledgers.put(l.getId(), l);
            return l;
        });
        when(ledgerRepo.findById(anyLong())).thenAnswer(inv -> Optional.ofNullable(ledgers.get(inv.getArgument(0))));

        when(razorpayService.createOrderForPayer(anyLong(), anyString(), anyString(), anyString())).thenAnswer(inv -> {
            Long demandId = inv.getArgument(0);
            String orderId = "order_test_" + demandId;
            String receiptNo = "RCP-ADM-" + demandId;
            PaymentTransaction tx = PaymentTransaction.builder()
                    .id(seqId.getAndIncrement())
                    .demandId(demandId)
                    .studentUsername(ledgers.get(demandId).getStudentId())
                    .feeHead("ADMISSION REGISTRATION FEE")
                    .razorpayOrderId(orderId)
                    .razorpayPaymentId("PENDING")
                    .razorpaySignature("PENDING")
                    .amountPaise(1_500_000L)
                    .currency("INR")
                    .receiptNo(receiptNo)
                    .status("CREATED")
                    .build();
            txByOrder.put(orderId, tx);
            return new RazorpayService.CreateOrderResult(
                    tx.getId(), "rzp_test_NexusErp2026", true, orderId, 1_500_000L, "INR",
                    receiptNo, demandId, "ADMISSION REGISTRATION FEE", inv.getArgument(2), inv.getArgument(3)
            );
        });
        when(txRepo.findByRazorpayOrderId(anyString())).thenAnswer(inv -> Optional.ofNullable(txByOrder.get(inv.getArgument(0))));
        when(txRepo.save(any(PaymentTransaction.class))).thenAnswer(inv -> {
            PaymentTransaction t = inv.getArgument(0);
            txByOrder.put(t.getRazorpayOrderId(), t);
            return t;
        });

        when(userRepo.findByEmailIgnoreCase(anyString())).thenAnswer(inv -> {
            String target = inv.getArgument(0);
            return usersById.values().stream()
                    .filter(u -> u.getEmail() != null && target.equalsIgnoreCase(u.getEmail()))
                    .findFirst();
        });
        when(userRepo.findByUsername(anyString())).thenAnswer(inv -> Optional.ofNullable(usersByUsername.get(inv.getArgument(0))));
        when(userRepo.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(seqId.getAndIncrement());
            usersById.put(u.getId(), u);
            usersByUsername.put(u.getUsername(), u);
            return u;
        });

        when(studentRepo.findByInstitutionalId(anyString())).thenReturn(Optional.empty());
        when(studentRepo.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        when(studentRepo.findByUser(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            return Optional.of(Student.builder()
                    .id(99L).institutionalId(u.getUsername()).name(u.getName())
                    .branch(u.getDepartment()).admissionYear(2026).user(u).build());
        });

        when(extendedRepo.findByUserId(anyLong())).thenAnswer(inv -> Optional.ofNullable(profilesByUser.get(inv.getArgument(0))));
        when(extendedRepo.save(any(UserExtendedProfile.class))).thenAnswer(inv -> {
            UserExtendedProfile p = inv.getArgument(0);
            if (p.getUser() != null) profilesByUser.put(p.getUser().getId(), p);
            return p;
        });

        when(tokenRepo.findByUserIdAndUsedAtIsNull(anyLong())).thenAnswer(inv -> {
            Long uid = inv.getArgument(0);
            return tokens.stream().filter(t -> t.getUser().getId().equals(uid) && t.getUsedAt() == null).toList();
        });
        when(tokenRepo.save(any(StudentOnboardingToken.class))).thenAnswer(inv -> {
            StudentOnboardingToken t = inv.getArgument(0);
            if (!tokens.contains(t)) tokens.add(t);
            return t;
        });
        when(tokenRepo.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(tokenRepo.findTopByUniversityIdIgnoreCaseAndCodeHashOrderByCreatedAtDesc(anyString(), anyString()))
                .thenAnswer(inv -> {
                    String uid = inv.getArgument(0);
                    String hash = inv.getArgument(1);
                    return tokens.stream()
                            .filter(t -> uid.equalsIgnoreCase(t.getUniversityId()) && hash.equals(t.getCodeHash()))
                            .reduce((first, second) -> second);
                });

        StudentOnboardingService onboardingService = new StudentOnboardingService(
                userRepo, studentRepo, extendedRepo, tokenRepo, appRepo, pkgService, encoder, auditService
        );
        AdmissionRegistrationService admissionService = new AdmissionRegistrationService(
                appRepo, studentRepo, userRepo, extendedRepo, ledgerRepo, txRepo, idService,
                razorpayService, pkgService, onboardingService, encoder, auditService, eventBusService
        );

        // 1. Initiate CSE student registration (JEE, INR 15,000)
        var cseApp = admissionService.submitApplication(
                new AdmissionRegistrationService.RegisterStudentRequest(
                        "Ananya Rao", "9876543210", "ananya@example.com",
                        "Computer Science", 2026, "JEE", "95.2%", "94.8%", 96.4
                ),
                "ADM0001"
        );
        assertEquals("APPLIED",cseApp.getStatus());
        assertThrows(ResponseStatusException.class,()->admissionService.beginPayment(cseApp.getId(),"ADM0001"));
        assertThrows(ResponseStatusException.class,()->admissionService.finalizeRegistration(cseApp.getId(),"ADM0001"));
        assertThrows(ResponseStatusException.class,()->admissionService.verifyApplication(cseApp.getId(),"ADM0001",new AdmissionRegistrationService.ReviewRequest(false,true,true,"Unreviewed evidence")));
        admissionService.verifyApplication(cseApp.getId(),"ADM0001",new AdmissionRegistrationService.ReviewRequest(true,true,true,"Manual review record 01"));
        assertThrows(ResponseStatusException.class,()->admissionService.approveMerit(cseApp.getId(),1,"ADM0001"));
        admissionService.approveMerit(cseApp.getId(),1,"ADMIN");
        var initCse=admissionService.beginPayment(cseApp.getId(),"ADM0001");
        assertEquals(1_500_000L, initCse.order().amountPaise());

        // 2. Finalize before Razorpay capture must fail with 402
        ResponseStatusException unpaidEx = assertThrows(ResponseStatusException.class,
                () -> admissionService.finalizeRegistration(initCse.application().getId(), "ADM0001"));
        assertEquals(HttpStatus.PAYMENT_REQUIRED, unpaidEx.getStatusCode());

        // 3. Mark Razorpay payment captured and finalize -> ID 26000010001 + single-use verification code
        PaymentTransaction txCse = txByOrder.get(initCse.order().orderId());
        txCse.setStatus("CAPTURED");
        txCse.setRazorpayPaymentId("pay_upi_cse_1");

        var finalizedCse = admissionService.finalizeRegistration(initCse.application().getId(), "ADM0001");
        assertEquals("26000010001", finalizedCse.universityId());
        assertEquals(15000.0, finalizedCse.amountPaidInr());
        assertNotNull(finalizedCse.verificationCode());
        assertEquals("26000010001", txCse.getStudentUsername());

        // 4. Register an IoT student -> ID 26000020001 (dept code 02)
        var iotApp = admissionService.submitApplication(
                new AdmissionRegistrationService.RegisterStudentRequest(
                        "Rohan Verma", "9811122233", "rohan@example.com",
                        "Internet of Things (IoT)", 2026, "12th", "91.0%", "93.4%", null
                ),
                "ADM0001"
        );
        admissionService.verifyApplication(iotApp.getId(),"ADM0001",new AdmissionRegistrationService.ReviewRequest(true,true,true,"Manual review record 02"));
        admissionService.approveMerit(iotApp.getId(),2,"ADMIN");
        var initIot=admissionService.beginPayment(iotApp.getId(),"ADM0001");
        PaymentTransaction txIot = txByOrder.get(initIot.order().orderId());
        txIot.setStatus("CAPTURED");
        txIot.setRazorpayPaymentId("pay_card_iot_1");
        var finalizedIot = admissionService.finalizeRegistration(initIot.application().getId(), "ADM0001");
        assertEquals("26000020001", finalizedIot.universityId());

        // 5. Verify shared onboarding link prefill & submit full student details + new password
        var verified = onboardingService.verify("26000010001", finalizedCse.verificationCode());
        assertEquals("Computer Science", verified.department());
        assertEquals("95.2%", verified.extendedProfile().tenthScore());
        assertEquals("94.8%", verified.extendedProfile().twelfthScore());

        var extUpdate = new ProfileResponse.ExtendedProfileDto(
                "Female", "2008-04-12", "O+", "Indian", "Telugu", "General",
                "Hostel Road, Vaddeswaram", "MG Road, Vijayawada", "Vijayawada", "Andhra Pradesh", "520002", "India",
                "9123456789", "ananya@example.com", "Ramesh Rao", "9876500000", "Father",
                "XXXX-XXXX-1234", "ABCDE1234F", null, "ABC-998877",
                "Ramesh Rao", "9876500000", "Engineer", "Lakshmi Rao", "9876511111", null, null,
                "KLU Public School", "CBSE", "2024", "95.2%",
                "Narayana Junior College", "BIEAP", "2026", "94.8%",
                "B.Tech CSE", "Artificial Intelligence", "Narayana Junior College"
        );
        var submitted = onboardingService.submit(new StudentOnboardingService.OnboardingSubmitRequest(
                "26000010001", finalizedCse.verificationCode(),
                "Ananya Rao", "ananya.updated@example.com", "9998887776", "MySecret#2026", extUpdate
        ));
        assertEquals("26000010001", submitted.universityId());

        User savedStudentUser = usersByUsername.get("26000010001");
        assertTrue(encoder.matches("MySecret#2026", savedStudentUser.getPassword()));
        assertEquals("Computer Science", savedStudentUser.getDepartment());
        assertEquals(Role.STUDENT, savedStudentUser.getRole());
        assertEquals("Vijayawada", profilesByUser.get(savedStudentUser.getId()).getCity());

        // 6. Second attempt with already-used code must fail with 410 GONE
        ResponseStatusException reusedEx = assertThrows(ResponseStatusException.class,
                () -> onboardingService.verify("26000010001", finalizedCse.verificationCode()));
        assertEquals(HttpStatus.GONE, reusedEx.getStatusCode());

        // 7. Admin/Admission regenerates code -> student can update details again once
        var regen = admissionService.regenerateOnboardingCode(finalizedCse.applicationId(), "admin");
        assertDoesNotThrow(() -> onboardingService.verify("26000010001", regen.verificationCode()));

        // 8. Management admission with document upload + early payment at submission still requires verification & approval
        java.nio.file.Path tempUploadDir = java.nio.file.Files.createTempDirectory("klu-adm-test");
        org.springframework.test.util.ReflectionTestUtils.setField(admissionService, "admissionUploadDir", tempUploadDir.toString());
        var mgmtApp = admissionService.submitApplication(
                new AdmissionRegistrationService.RegisterStudentRequest(
                        "Meera Nair", "9822233344", "meera@example.com",
                        "Computer Science", 2026, "MANAGEMENT", "90.0%", "91.5%", null
                ),
                "ADM0001"
        );
        var marksheet = new org.springframework.mock.web.MockMultipartFile(
                "marksheet", "marksheet.pdf", "application/pdf", "pdf-bytes".getBytes());
        var aadhaar = new org.springframework.mock.web.MockMultipartFile(
                "aadhaar", "aadhaar.png", "image/png", "png-bytes".getBytes());
        var docView = admissionService.uploadDocuments(mgmtApp.getId(), marksheet, aadhaar, "ADM0001");
        assertTrue(docView.hasMarksheet());
        assertTrue(docView.hasAadhaar());
        assertEquals("marksheet.pdf", admissionService.loadDocument(mgmtApp.getId(), "marksheet").originalName());
        assertEquals("aadhaar.png", admissionService.loadDocument(mgmtApp.getId(), "aadhaar").originalName());

        var earlyOrder = admissionService.beginApplicationFeePayment(mgmtApp.getId(), "ADM0001");
        PaymentTransaction txMgmt = txByOrder.get(earlyOrder.order().orderId());
        txMgmt.setStatus("CAPTURED");
        txMgmt.setRazorpayPaymentId("pay_mgmt_1");

        // Finalizing before verification & merit approval must fail even when paid
        assertThrows(ResponseStatusException.class,
                () -> admissionService.finalizeRegistration(mgmtApp.getId(), "ADMIN"));

        admissionService.verifyApplication(mgmtApp.getId(), "ADM0001",
                new AdmissionRegistrationService.ReviewRequest(true, true, true, "Checked marksheet & aadhaar"));
        admissionService.approveMerit(mgmtApp.getId(), 3, "ADMIN");

        var finalizedMgmt = admissionService.finalizeRegistration(mgmtApp.getId(), "ADMIN");
        assertEquals("26000010002", finalizedMgmt.universityId());
        org.springframework.util.FileSystemUtils.deleteRecursively(tempUploadDir);
    }
}
