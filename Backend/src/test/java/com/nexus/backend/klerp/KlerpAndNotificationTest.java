package com.nexus.backend.klerp;

import com.nexus.backend.academic.AcademicExamController;
import com.nexus.backend.academic.CondonationRequestRepository;
import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.academic.LmsSubmissionRepository;
import com.nexus.backend.academic.SemesterCourseOffering;
import com.nexus.backend.academic.SemesterCourseOfferingRepository;
import com.nexus.backend.controller.NotificationController;
import com.nexus.backend.controller.ProfileController;
import com.nexus.backend.events.DomainEventOutbox;
import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.events.EventOutboxStatus;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.finance.FeeWaiverRequest;
import com.nexus.backend.finance.FeeWaiverRequestRepository;
import com.nexus.backend.finance.FinanceController;
import com.nexus.backend.finance.PaymentTransaction;
import com.nexus.backend.finance.PaymentTransactionRepository;
import com.nexus.backend.finance.RazorpayController;
import com.nexus.backend.finance.RazorpayService;
import com.nexus.backend.model.DisciplineIssue;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Mark;
import com.nexus.backend.model.Notification;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.Subject;
import com.nexus.backend.model.User;
import com.nexus.backend.model.UserExtendedProfile;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.AccessPackageRepository;
import com.nexus.backend.repository.AttendanceRepository;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.DisciplineIssueRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.MarkRepository;
import com.nexus.backend.repository.NotificationRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.SubjectRepository;
import com.nexus.backend.repository.UserExtendedProfileRepository;
import com.nexus.backend.repository.UserPermissionOverrideRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.service.ErpNotificationService;
import com.nexus.backend.services.CampusServicesController;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelGatePassRepository;
import com.nexus.backend.services.LibraryBook;
import com.nexus.backend.services.LibraryBookRepository;
import com.nexus.backend.services.MaintenanceTicketRepository;
import com.nexus.backend.services.ProcurementIndentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class KlerpAndNotificationTest {

    private UserDetails principal(String username) {
        return org.springframework.security.core.userdetails.User
                .withUsername(username)
                .password("encoded")
                .roles("STUDENT")
                .build();
    }

    @Test
    void catalogExposesAllKlerpMenuSectionsFeeHeadsPsychometricTestsAndThemes() {
        KlerpModulesController controller = new KlerpModulesController(
                mock(KlerpModuleEntryRepository.class),
                mock(NoDueClearanceRepository.class),
                mock(UserRepository.class),
                mock(AuditService.class),
                mock(EventBusService.class)
        );

        Map<String, Object> catalog = controller.getFullPortalCatalog();
        assertEquals("KL ERP", catalog.get("portalName"));
        assertEquals(18, controller.getModuleCatalog("FEE_PAYMENTS").get("items") instanceof List<?> list ? list.size() : 0);
        assertEquals(5, controller.listPsychometricTests().size());
        assertEquals("16PF", controller.listPsychometricTests().get(0).code());
        assertEquals(7, controller.listThemes().size());
        assertEquals(25, KlerpPortalCatalog.STUDENT_MENU_SECTIONS.size());
    }

    @Test
    void financeControllerExposesKlerpFeeHeadsAndSemesterStructure() {
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        User student = User.builder().id(10L).username("26000019999").role(Role.STUDENT).build();
        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(student));
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                FeeLedger.builder().id(1L).studentId("26000019999").feeHead("TUITION FEE").semester("2026-27 ODD").amount(90000.0).paidAmount(90000.0).status("PAID").build(),
                FeeLedger.builder().id(2L).studentId("26000019999").feeHead("END SEM EXAM FEE").semester("2026-27 ODD").amount(2500.0).paidAmount(0.0).status("DUE").build()
        ));

        FinanceController financeController = new FinanceController(
                ledgerRepo,
                mock(FeeWaiverRequestRepository.class),
                mock(StudentRepository.class),
                userRepo,
                mock(SegregationOfDutyService.class),
                mock(AuditService.class),
                mock(EventBusService.class)
        );

        assertEquals(18, financeController.listKlerpFeeHeads().size());
        assertEquals("PAY - TUITION FEE", financeController.listKlerpFeeHeads().get(3).klerpLabel());

        FinanceController.FeeStructureResponse structure = financeController.getFeeStructure(null, "2026-27 ODD", principal("26000019999"));
        assertEquals(92500.0, structure.totalAmount());
        assertEquals(90000.0, structure.totalPaid());
        assertEquals(2500.0, structure.totalDue());
        assertEquals("DUES_PENDING", structure.clearanceStatus());
    }

    @Test
    void razorpayVerifyStatusChecksOwnershipAndErpLedgerSync() {
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        PaymentTransactionRepository txRepo = mock(PaymentTransactionRepository.class);
        User student = User.builder().id(10L).username("26000019999").role(Role.STUDENT).build();

        PaymentTransaction captured = PaymentTransaction.builder()
                .id(77L)
                .demandId(21L)
                .studentUsername("26000019999")
                .feeHead("HOSTEL FEE")
                .semester("2026-27 ODD")
                .razorpayOrderId("order_klu_77")
                .receiptNo("RCP-KL77")
                .amountPaise(4500000L)
                .status("CAPTURED")
                .gstReceiptUrl("/api/finance/razorpay/receipt/RCP-KL77")
                .updatedAt(LocalDateTime.now())
                .build();
        when(txRepo.findByStudentUsernameOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(captured));
        when(ledgerRepo.findById(21L)).thenReturn(Optional.of(
                FeeLedger.builder().id(21L).studentId("26000019999").feeHead("HOSTEL FEE").amount(45000.0).paidAmount(45000.0).status("PAID").build()
        ));

        RazorpayService razorpayService = new RazorpayService(
                ledgerRepo, txRepo, mock(StudentRepository.class), mock(UserRepository.class),
                mock(NoDueClearanceRepository.class), mock(SegregationOfDutyService.class),
                mock(AuditService.class), mock(EventBusService.class)
        );
        List<RazorpayService.PaymentStatusVerification> statuses = razorpayService.verifyPaymentStatus("order_klu_77", null, student);
        assertEquals(1, statuses.size());
        assertTrue(statuses.get(0).erpSynced());
        assertEquals("CAPTURED", statuses.get(0).gatewayStatus());
        assertEquals("PAID", statuses.get(0).erpLedgerStatus());
    }

    @Test
    void notificationServiceAndControllerTrackUnreadBadgeAndDomainEvents() {
        NotificationRepository notifRepo = mock(NotificationRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        User student = User.builder().id(10L).username("26000019999").role(Role.STUDENT).active(true).build();
        User otherStudent = User.builder().id(11L).username("2400031115").role(Role.STUDENT).active(true).build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(student));
        when(userRepo.findByUsername("2400031115")).thenReturn(Optional.of(otherStudent));
        when(notifRepo.save(any(Notification.class))).thenAnswer(inv -> {
            Notification n = inv.getArgument(0);
            if (n.getId() == null) n.setId(500L);
            return n;
        });

        ErpNotificationService notifService = new ErpNotificationService(notifRepo, userRepo);
        NotificationController notifController = new NotificationController(notifService, notifRepo, userRepo);

        DomainEventOutbox event = DomainEventOutbox.builder()
                .id(1L)
                .eventType(DomainEventType.FEE_PAYMENT_RECEIVED)
                .sourceModule(ErpModule.FEES)
                .correlationId("RCP-9911")
                .payloadJson("{\"studentUsername\":\"26000019999\"}")
                .status(EventOutboxStatus.PROCESSED)
                .createdAt(LocalDateTime.now())
                .build();
        notifService.onDomainEvent(new EventBusService.DispatchedDomainEvent(event));

        Notification saved = Notification.builder()
                .id(500L)
                .type("SUCCESS")
                .text("Fee payment confirmed. Receipt RCP-9911 generated.")
                .read(false)
                .user(student)
                .createdAt(LocalDateTime.now())
                .build();
        when(notifRepo.findByUserOrderByIdDesc(student)).thenReturn(List.of(saved));
        when(notifRepo.countUnreadByUser(student)).thenReturn(1L);
        when(notifRepo.findById(500L)).thenReturn(Optional.of(saved));

        Map<String, Object> badge = notifController.getPushBadge(principal("26000019999"));
        assertEquals(1L, badge.get("unreadCount"));

        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> notifController.markRead(500L, principal("2400031115")));
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        notifController.markAllRead(principal("26000019999"));
        assertTrue(saved.getRead());
    }

    @Test
    void campusServicesReturnsHostelPowerMeterAndLibraryCirculation() {
        LibraryBookRepository bookRepo = mock(LibraryBookRepository.class);
        HostelGatePassRepository passRepo = mock(HostelGatePassRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        NoDueClearanceRepository noDueRepo = mock(NoDueClearanceRepository.class);
        FeeLedgerRepository feeLedgerRepo = mock(FeeLedgerRepository.class);

        User student = User.builder()
                .id(10L)
                .username("26000019999")
                .name("Aarav")
                .role(Role.STUDENT)
                .hostelBlock("Tulip Block")
                .roomNumber("304")
                .build();
        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(student));
        when(passRepo.findTop5ByStudentUsernameOrderByOutTimeDesc("26000019999")).thenReturn(List.of(
                HostelGatePass.builder().id(1L).studentUsername("26000019999").hostelBlock("Tulip Block").roomNo("304").status("WARDEN_APPROVED").build()
        ));
        when(bookRepo.findAll()).thenReturn(List.of(
                LibraryBook.builder().id(1L).isbn("978-0134685991").title("Effective Java").issuedToUsername("26000019999").fineAmount(50.0).availableCopies(2).build(),
                LibraryBook.builder().id(2L).isbn("978-0262033848").title("CLRS").issuedToUsername("other").fineAmount(100.0).availableCopies(1).build()
        ));
        when(noDueRepo.findByStudentUsername("26000019999")).thenReturn(Optional.of(
                NoDueClearance.builder().id(3L).studentUsername("26000019999").libraryCleared(false).status("PENDING").updatedAt(LocalDateTime.now()).build()
        ));
        when(feeLedgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of());

        CampusServicesController controller = new CampusServicesController(
                bookRepo, passRepo, mock(ProcurementIndentRepository.class),
                mock(MaintenanceTicketRepository.class), userRepo,
                mock(PermissionMatrixService.class), mock(EventBusService.class)
        );
        ReflectionTestUtils.setField(controller, "noDueRepository", noDueRepo);
        ReflectionTestUtils.setField(controller, "feeLedgerRepository", feeLedgerRepo);

        var room = controller.myHostelRoomInfo(principal("26000019999"));
        assertEquals("ALLOCATED", room.allocationStatus());
        assertEquals("RFID-PWR-304", room.rfidMeterId());
        assertTrue(room.currentUnitsKwh() >= 42.0);
        assertEquals(1, room.recentGatePasses().size());

        var lib = controller.myLibraryCirculation(principal("26000019999"));
        assertEquals(1, lib.borrowedBooks().size());
        assertEquals(50.0, lib.totalFineDue());
        assertFalse(lib.libraryNoDueCleared());
    }

    @Test
    void menuSearchAndFcmTokenUnreadCountMatchKlerpHtmlContracts() {
        KlerpModulesController klerpController = new KlerpModulesController(
                mock(KlerpModuleEntryRepository.class),
                mock(NoDueClearanceRepository.class),
                mock(UserRepository.class),
                mock(AuditService.class),
                mock(EventBusService.class)
        );
        List<KlerpModulesController.MenuSearchItem> allMenu = klerpController.searchMenu(null);
        assertTrue(allMenu.size() >= 45);
        List<KlerpModulesController.MenuSearchItem> cgpaHits = klerpController.searchMenu("cgpa");
        assertEquals(1, cgpaHits.size());
        assertEquals("My CGPA", cgpaHits.get(0).label());
        assertTrue(cgpaHits.get(0).legacyRoute().contains("searchgetmycgpa"));

        NotificationRepository notifRepo = mock(NotificationRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        User student = User.builder().id(10L).username("26000019999").role(Role.STUDENT).active(true).build();
        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(student));
        when(notifRepo.countUnreadByUser(student)).thenReturn(3L);

        ErpNotificationService notifService = new ErpNotificationService(notifRepo, userRepo);
        NotificationController notifController = new NotificationController(notifService, notifRepo, userRepo);

        Map<String, Object> unreadResp = notifController.getUnreadCount(principal("26000019999"));
        assertEquals(3L, unreadResp.get("count"));
        assertEquals(3L, unreadResp.get("unreadCount"));

        Map<String, Object> fcmSave = notifController.saveFcmToken(
                new NotificationController.FcmTokenRequest("fcm-token-xyz-1", "android"),
                principal("26000019999")
        );
        assertEquals("SAVED", fcmSave.get("status"));
        assertEquals(1, fcmSave.get("totalDevices"));
        // Saving the same token again updates without duplicating
        notifController.saveFcmToken(
                new NotificationController.FcmTokenRequest("fcm-token-xyz-1", "web"),
                principal("26000019999")
        );
        assertEquals(1, notifController.listFcmTokens(principal("26000019999")).size());
    }

    @Test
    void cgpaSummaryComputesDeclaredObtainedAwaitingAndZeroCreditPassCourses() {
        UserRepository userRepo = mock(UserRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        SubjectRepository subjectRepo = mock(SubjectRepository.class);
        AttendanceRepository attendanceRepo = mock(AttendanceRepository.class);
        MarkRepository markRepo = mock(MarkRepository.class);
        CondonationRequestRepository condRepo = mock(CondonationRequestRepository.class);
        CourseRegistrationRepository regRepo = mock(CourseRegistrationRepository.class);
        LmsSubmissionRepository subRepo = mock(LmsSubmissionRepository.class);
        SemesterCourseOfferingRepository offRepo = mock(SemesterCourseOfferingRepository.class);

        User studentUser = User.builder().id(10L).username("26000019999").name("Aarav Sharma").role(Role.STUDENT).build();
        Student student = Student.builder()
                .id(1L)
                .institutionalId("26000019999")
                .name("Aarav Sharma")
                .user(studentUser)
                .cgpa(0.0)
                .build();

        Subject osSub = Subject.builder().id(101L).code("24CS2101").name("Operating Systems").credit(4).build();
        Subject dbmsSub = Subject.builder().id(102L).code("24CS2202").name("Database Systems").credit(3).build();
        Subject pSub = Subject.builder().id(103L).code("24UC0001").name("Social Internship").credit(0).build();
        Subject failSub = Subject.builder().id(104L).code("24CS2209").name("Compiler Design").credit(2).build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(studentRepo.findByUser(studentUser)).thenReturn(Optional.of(student));
        when(markRepo.findByStudentId(1L)).thenReturn(List.of(
                Mark.builder().id(1L).student(student).subject(osSub).courseCode("24CS2101").marks(84).grade("A+").semester("2025-26 ODD").approvalStatus("PUBLISHED").build(),
                Mark.builder().id(2L).student(student).subject(dbmsSub).courseCode("24CS2202").marks(75).grade("A").semester("2025-26 EVEN").approvalStatus("PUBLISHED").build(),
                Mark.builder().id(3L).student(student).subject(pSub).courseCode("24UC0001").marks(82).grade("P").semester("2025-26 ODD").approvalStatus("PUBLISHED").build(),
                Mark.builder().id(4L).student(student).subject(failSub).courseCode("24CS2209").marks(30).grade("F").semester("2025-26 EVEN").approvalStatus("PUBLISHED").build()
        ));
        when(regRepo.findByStudentUsernameOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                CourseRegistration.builder().id(1L).studentUsername("26000019999").courseCode("24CS2101").courseName("Operating Systems").credits(4).semester("2025-26 ODD").status("SAVED").build(),
                CourseRegistration.builder().id(2L).studentUsername("26000019999").courseCode("24CS2202").courseName("Database Systems").credits(3).semester("2025-26 EVEN").status("SAVED").build(),
                CourseRegistration.builder().id(3L).studentUsername("26000019999").courseCode("24UC0001").courseName("Social Internship").credits(0).semester("2025-26 ODD").status("SAVED").build(),
                CourseRegistration.builder().id(4L).studentUsername("26000019999").courseCode("24CS2209").courseName("Compiler Design").credits(2).semester("2025-26 EVEN").status("SAVED").build(),
                CourseRegistration.builder().id(5L).studentUsername("26000019999").courseCode("24CS3105").courseName("Distributed Systems").credits(4).semester("2026-27 ODD").status("SAVED").build()
        ));
        when(offRepo.findAll()).thenReturn(List.of(
                SemesterCourseOffering.builder().courseCode("24CS3105").courseName("Distributed Systems").credits(4).semester("2026-27 ODD").build()
        ));

        AcademicExamController academicController = new AcademicExamController(
                userRepo, studentRepo, subjectRepo, attendanceRepo, markRepo,
                condRepo, regRepo, subRepo,
                mock(PermissionMatrixService.class), mock(SegregationOfDutyService.class),
                mock(AuditService.class), mock(EventBusService.class)
        );
        ReflectionTestUtils.setField(academicController, "offeringRepository", offRepo);

        AcademicExamController.CgpaSummaryResponse summary =
                academicController.getCgpaSummary(null, null, null, principal("26000019999"));

        assertEquals(13.0, summary.registeredCredits());
        assertEquals(9.0, summary.resultDeclaredCredits());
        assertEquals(7.0, summary.obtainedCredits());
        assertEquals(4.0, summary.resultAwaitingCredits());
        // (9.0*4 + 8.0*3 + 9.0*0 + 0.0*2) = 60.0 ; 60.0 / 9.0 = 6.67
        assertEquals(60.0, summary.cumulative());
        assertEquals(6.67, summary.cgpa());
        assertEquals(List.of("24CS3105"), summary.resultNotYetDeclared());
        assertEquals(4, summary.totalItems());
        assertEquals("2025-2026", summary.rows().get(0).regAcademicYear());
        assertEquals("Odd Sem", summary.rows().get(0).regSem());
        assertEquals("P", summary.rows().get(2).promotion());
        assertEquals("F", summary.rows().get(3).promotion());

        ResponseStatusException forbidden = assertThrows(ResponseStatusException.class,
                () -> academicController.getCgpaSummary("2400099999", null, null, principal("26000019999")));
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());
    }

    @Test
    void studentFeeDuesReportCategorizesSemHostelTransportFineAndConsolidatedTotals() {
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        FeeWaiverRequestRepository waiverRepo = mock(FeeWaiverRequestRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        PaymentTransactionRepository txRepo = mock(PaymentTransactionRepository.class);
        NoDueClearanceRepository noDueRepo = mock(NoDueClearanceRepository.class);

        User studentUser = User.builder()
                .id(10L)
                .username("26000019999")
                .name("Deepak Kumar")
                .role(Role.STUDENT)
                .hostelBlock("Himalaya")
                .roomNumber("3 BED - AC")
                .build();
        Student student = Student.builder()
                .id(1L)
                .institutionalId("26000019999")
                .name("Deepak Kumar")
                .admissionYear(2024)
                .user(studentUser)
                .build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(studentRepo.findByInstitutionalId("26000019999")).thenReturn(Optional.of(student));
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                FeeLedger.builder().id(1L).studentId("26000019999").feeHead("SEMESTER TUITION FEE").semester("2026-27 EVEN").amount(116000.0).paidAmount(106000.0).status("PARTIAL").build(),
                FeeLedger.builder().id(2L).studentId("26000019999").feeHead("HOSTEL FEE").semester("2026-27 ODD").amount(169200.0).paidAmount(96600.0).status("PARTIAL").build(),
                FeeLedger.builder().id(3L).studentId("26000019999").feeHead("TRANSPORT FEE").semester("2026-27 ODD").amount(0.0).paidAmount(0.0).status("PAID").build(),
                FeeLedger.builder().id(4L).studentId("26000019999").feeHead("NODUE OPTION: SKILL OFFICE").semester("2026-27 EVEN").amount(6000.0).paidAmount(0.0).status("DUE").build()
        ));
        when(waiverRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                FeeWaiverRequest.builder().id(10L).studentId("26000019999").ledgerId(1L).waiverAmount(44000.0).status("APPROVED").build()
        ));
        when(txRepo.findByStudentUsernameOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                PaymentTransaction.builder().id(99L).demandId(1L).studentUsername("26000019999").receiptNo("SBI:P-80045:T-1798024205").amountPaise(9900000L).status("CAPTURED").updatedAt(LocalDateTime.of(2026, 12, 23, 10, 0)).build()
        ));
        when(noDueRepo.findByStudentUsername("26000019999")).thenReturn(Optional.empty());

        FinanceController financeController = new FinanceController(
                ledgerRepo, waiverRepo, studentRepo, userRepo,
                mock(SegregationOfDutyService.class), mock(AuditService.class), mock(EventBusService.class)
        );
        ReflectionTestUtils.setField(financeController, "paymentTransactionRepository", txRepo);
        ReflectionTestUtils.setField(financeController, "noDueClearanceRepository", noDueRepo);

        FinanceController.StudentFeeDuesReport report = financeController.getStudentFeeDuesReport(null, principal("26000019999"));
        assertEquals("26000019999", report.universityId());
        assertEquals(3, report.currentYearOfStudy());
        assertEquals(1, report.semFeeDues().size());
        assertEquals(160000.0, report.semFeeDues().get(0).totalAmountWithoutConcession());
        assertEquals(44000.0, report.semFeeDues().get(0).totalConcessionAmount());
        assertTrue(report.semFeeDues().get(0).receiptDetails().contains("SBI:P-80045:T-1798024205"));
        assertEquals(1, report.hostelFeeDues().size());
        assertEquals(1, report.transportFeeDues().size());
        assertEquals(1, report.fineFeeDues().size());
        assertEquals(10000.0, report.consolidatedDueList().semFeeDue());
        assertEquals(72600.0, report.consolidatedDueList().hostelFeeDue());
        assertEquals(6000.0, report.consolidatedDueList().fineDue());
        assertEquals(88600.0, report.consolidatedDueList().totalConsolidatedDue());
    }

    @Test
    void paymentOptionsAndPlaceOrderHandleFixedAndVariableChildItems() {
        FeeLedgerRepository ledgerRepo = mock(FeeLedgerRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        User studentUser = User.builder().id(10L).username("26000019999").name("Deepak").email("d@klu.edu.in").phone("9876543210").role(Role.STUDENT).build();
        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(studentRepo.findByUser(studentUser)).thenReturn(Optional.of(
                Student.builder().id(1L).institutionalId("26000019999").admissionYear(2024).user(studentUser).build()
        ));
        when(ledgerRepo.findByStudentIdOrderByCreatedAtDesc("26000019999")).thenReturn(List.of(
                FeeLedger.builder().id(2L).studentId("26000019999").feeHead("HOSTEL ACCOMMODATION FEE").semester("2026-27 ODD").amount(72600.0).paidAmount(0.0).status("DUE").build()
        ));

        FinanceController financeController = new FinanceController(
                ledgerRepo, mock(FeeWaiverRequestRepository.class), studentRepo, userRepo,
                mock(SegregationOfDutyService.class), mock(AuditService.class), mock(EventBusService.class)
        );
        var opts = financeController.getPaymentOptions("HOSTEL", "KLVZA", principal("26000019999"));
        assertEquals(6, opts.childItems().size());
        assertEquals(4, opts.banks().size());
        assertEquals(5, opts.steps().size());

        var fixedQuote = financeController.getChildItemQuote(27, null, principal("26000019999"));
        assertFalse(fixedQuote.isVariable());
        assertEquals(5000.0, fixedQuote.amount());

        var variableQuote = financeController.getChildItemQuote(23, "Odd Sem", principal("26000019999"));
        assertTrue(variableQuote.isVariable());
        assertEquals(72600.0, variableQuote.amount());

        RazorpayService razorpayService = mock(RazorpayService.class);
        when(razorpayService.createQuickOrder("HOSTEL CAUTION DEPOSIT", 5000.0, "2026-27 ODD", "26000019999"))
                .thenReturn(new RazorpayService.CreateOrderResult(
                        1L, "rzp_test_NexusErp2026", true, "order_caution_1", 500000L, "INR",
                        "RCP-27", 5L, "HOSTEL CAUTION DEPOSIT", "Deepak", "d@klu.edu.in"
                ));
        RazorpayController razorpayController = new RazorpayController(razorpayService, userRepo);
        Map<String, Object> placed = razorpayController.placeKlerpOrder(
                new RazorpayController.PlaceOrderRequest("HOSTEL", 27, "2026-2027", 3, "Odd Sem", "d@klu.edu.in", "9876543210", "INR", 1.0, "SBI"),
                principal("26000019999")
        );
        assertEquals("SBI", placed.get("bankCode"));
        assertEquals("Hostel Caution Deposit", placed.get("childItem"));
        verify(razorpayService).createQuickOrder("HOSTEL CAUTION DEPOSIT", 5000.0, "2026-27 ODD", "26000019999");
    }

    @Test
    void klerpProfileTabsReturnsAll13TabsAndUpdatesBioMetadata() {
        UserRepository userRepo = mock(UserRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserExtendedProfileRepository extRepo = mock(UserExtendedProfileRepository.class);
        DisciplineIssueRepository dispRepo = mock(DisciplineIssueRepository.class);
        CourseRegistrationRepository regRepo = mock(CourseRegistrationRepository.class);
        KlerpModuleEntryRepository entryRepo = mock(KlerpModuleEntryRepository.class);
        AuditService auditService = mock(AuditService.class);

        User studentUser = User.builder()
                .id(10L).username("26000019999").name("Deepak Kumar").email("dky@klu.edu.in").phone("9876543210")
                .role(Role.STUDENT).department("1104 - KLVZA - CSE-2").hostelBlock("KLVZA-H1").active(true).build();
        Student student = Student.builder()
                .id(1L).institutionalId("26000019999").name("Deepak Kumar").admissionYear(2024).branch("CSE").user(studentUser).build();
        UserExtendedProfile ext = UserExtendedProfile.builder()
                .id(1L).user(studentUser).dateOfBirth("14-10-2006").bloodGroup("B+ve").heightCm("180 cm").weightKg("65 kg")
                .regulation("R24").program("UG").campus("KLVZA").tcStatus("Not Issued").build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(studentRepo.findByUser(studentUser)).thenReturn(Optional.of(student));
        when(extRepo.findByUserId(10L)).thenReturn(Optional.of(ext));
        when(dispRepo.findByUserIdOrderByCreatedAtDesc(10L)).thenReturn(List.<DisciplineIssue>of());
        when(regRepo.findByStudentUsernameOrderByCreatedAtDesc("26000019999")).thenReturn(List.of());
        when(entryRepo.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc("CLUBS", "26000019999")).thenReturn(List.of());

        ProfileController controller = new ProfileController(
                mock(FacultyRepository.class), studentRepo, userRepo, mock(HostelGatePassRepository.class),
                mock(AccessPackageRepository.class), mock(CourseRepository.class), mock(AccessPackageService.class),
                mock(DepartmentScopeGuard.class), mock(UserPermissionOverrideRepository.class),
                extRepo, dispRepo, mock(PasswordEncoder.class), auditService
        );
        ReflectionTestUtils.setField(controller, "registrationRepository", regRepo);
        ReflectionTestUtils.setField(controller, "klerpModuleEntryRepository", entryRepo);

        var tabs = controller.getKlerpProfileTabs(null, principal("26000019999"));
        assertEquals(13, tabs.tabDefinitions().size());
        assertEquals("Personal Information", tabs.tabDefinitions().get(0).label());
        assertEquals("Discipline Issues", tabs.tabDefinitions().get(11).label());
        assertEquals("R24", tabs.bioCard().regulation());
        assertEquals("UG", tabs.bioCard().program());
        assertEquals("KLVZA", tabs.personalInformation().campus());

        when(extRepo.save(any(UserExtendedProfile.class))).thenAnswer(inv -> inv.getArgument(0));
        var updated = controller.updateKlerpBio(
                null,
                new ProfileController.KlerpBioUpdateRequest(
                        "Deepak", "", "Kumar", "28-03-2024", "181 cm", "66 kg", "R24", "UG",
                        "DEVI", "Single", "MOLE", "NA", "SITAMARHI", "Not Issued", "Hindu",
                        "B.Tech CSE", "SIDHART", "KLVZA", "Regular", "Hostler", "1104 - KLVZA - CSE-2",
                        "Dr. Advisor", "advisor@klu.edu.in"
                ),
                principal("26000019999")
        );
        assertEquals("28-03-2024", updated.bioCard().admissionDate());
        assertEquals("181 cm", updated.bioCard().heightCm());
        assertEquals("SITAMARHI", updated.personalInformation().placeOfBirth());
    }
}
