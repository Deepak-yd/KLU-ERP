package com.nexus.backend.admissions;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.finance.PaymentTransaction;
import com.nexus.backend.finance.PaymentTransactionRepository;
import com.nexus.backend.finance.RazorpayService;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.*;
import com.nexus.backend.service.StudentOnboardingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdmissionRegistrationService {

    public static final double REGISTRATION_FEE_INR = 15000.0;
    public static final long REGISTRATION_FEE_PAISE = 1_500_000L;
    private static final List<String> ADMISSION_TYPES = List.of("JEE", "12TH", "ENTRANCE_TEST", "MANAGEMENT");

    private final AdmissionApplicationRepository applicationRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final UserExtendedProfileRepository extendedProfileRepository;
    private final FeeLedgerRepository feeLedgerRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final InstitutionalIdService idService;
    private final RazorpayService razorpayService;
    private final AccessPackageService accessPackageService;
    private final StudentOnboardingService onboardingService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${app.mail.from:no-reply@localhost}")
    private String mailFrom;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${MAIL_HOST:}")
    private String mailHost;

    @Autowired
    public AdmissionRegistrationService(
            AdmissionApplicationRepository applicationRepository,
            StudentRepository studentRepository,
            UserRepository userRepository,
            UserExtendedProfileRepository extendedProfileRepository,
            FeeLedgerRepository feeLedgerRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            InstitutionalIdService idService,
            RazorpayService razorpayService,
            AccessPackageService accessPackageService,
            StudentOnboardingService onboardingService,
            PasswordEncoder passwordEncoder,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.applicationRepository = applicationRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.extendedProfileRepository = extendedProfileRepository;
        this.feeLedgerRepository = feeLedgerRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.idService = idService;
        this.razorpayService = razorpayService;
        this.accessPackageService = accessPackageService;
        this.onboardingService = onboardingService;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    public AdmissionMetadataResponse getMetadata() {
        List<DepartmentCodeDto> departments = idService.getDepartmentCodes().entrySet().stream()
                .map(e -> new DepartmentCodeDto(e.getKey(), e.getValue()))
                .toList();
        return new AdmissionMetadataResponse(
                REGISTRATION_FEE_INR,
                ADMISSION_TYPES,
                departments,
                "/student-onboarding",
                "YY000DDNNNN (2-digit Admission Year + 000 + 2-digit Department Code + 4-digit First-Come Sequence)"
        );
    }

    @Transactional(readOnly = true)
    public List<AdmissionApplicationView> listApplications() {
        Map<Long, StudentOnboardingService.OnboardingStatusSummary> onboardingByUserId = onboardingService.statusByUserId();
        Map<String, StudentOnboardingService.OnboardingStatusSummary> statusByUsername = new HashMap<>();
        for (User studentUser : userRepository.findByRole(Role.STUDENT)) {
            StudentOnboardingService.OnboardingStatusSummary summary = onboardingByUserId.get(studentUser.getId());
            if (summary != null) {
                statusByUsername.put(studentUser.getUsername().toUpperCase(Locale.ROOT), summary);
            }
        }

        return applicationRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(app -> {
                    StudentOnboardingService.OnboardingStatusSummary st = app.getEnrolledStudentId() == null
                            ? null
                            : statusByUsername.get(app.getEnrolledStudentId().toUpperCase(Locale.ROOT));
                    return new AdmissionApplicationView(
                            app.getId(),
                            app.getApplicantName(),
                            app.getPhone(),
                            app.getEmail(),
                            app.getDepartment(),
                            app.getAdmissionYear(),
                            app.getAdmissionType(),
                            app.getTenthMarks(),
                            app.getTwelfthMarks(),
                            app.getEntranceScore(),
                            app.getRegistrationFeeAmount(),
                            app.getPaymentStatus(),
                            app.getRazorpayOrderId(),
                            app.getRazorpayPaymentId(),
                            app.getReceiptNo(),
                            app.getStatus(),
                            app.getRegisteredBy(),
                            app.getEnrolledStudentId(),
                            app.isOnboardingCompleted() || (st != null && st.onboardingCompleted()),
                            st != null && st.hasActiveCode(),
                            st == null ? null : st.codeHint(),
                            app.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public InitiateRegistrationResponse initiateRegistration(RegisterStudentRequest request, String actorUsername) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student registration details are required.");
        }
        String name = trimToNull(request.applicantName());
        String phone = trimToNull(request.phone());
        String email = normalizeEmail(request.email());
        String department = trimToNull(request.department());
        int year = request.admissionYear() == null ? LocalDateTime.now().getYear() : request.admissionYear();
        String admissionType = normalizeAdmissionType(request.admissionType());
        String tenthMarks = trimToNull(request.tenthMarks());
        String twelfthMarks = trimToNull(request.twelfthMarks());

        if (name == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student full name is required.");
        }
        if (phone == null || phone.replaceAll("\\D", "").length() < 7) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid phone number.");
        }
        if (email == null || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid personal email address.");
        }
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An ERP account already uses this personal email address.");
        }
        if (department == null || !idService.isSupportedDepartment(department)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select one of the supported departments.");
        }
        if (year < 2000 || year > 2099) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admission year must be between 2000 and 2099.");
        }
        if (tenthMarks == null || twelfthMarks == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both 10th marks and 12th marks are required.");
        }

        LocalDateTime now = LocalDateTime.now();
        AdmissionApplication app = applicationRepository.save(AdmissionApplication.builder()
                .applicantName(name)
                .phone(phone)
                .email(email)
                .department(department)
                .admissionYear(year)
                .admissionType(admissionType)
                .tenthMarks(tenthMarks)
                .twelfthMarks(twelfthMarks)
                .entranceScore(request.entranceScore())
                .quotaCategory(admissionType)
                .registrationFeeAmount(REGISTRATION_FEE_INR)
                .paymentStatus("PENDING")
                .status("PAYMENT_PENDING")
                .registeredBy(actorUsername)
                .onboardingCompleted(false)
                .createdAt(now)
                .build());

        FeeLedger registrationDemand = feeLedgerRepository.save(FeeLedger.builder()
                .studentId("ADM-APP-" + app.getId())
                .feeHead("ADMISSION REGISTRATION FEE")
                .amount(REGISTRATION_FEE_INR)
                .paidAmount(0.0)
                .status("DUE")
                .collectedBy(actorUsername)
                .createdAt(now)
                .build());

        RazorpayService.CreateOrderResult order = razorpayService.createOrderForPayer(
                registrationDemand.getId(),
                actorUsername,
                name,
                email
        );

        app.setRazorpayOrderId(order.orderId());
        app.setReceiptNo(order.receiptNo());
        AdmissionApplication saved = applicationRepository.save(app);

        return new InitiateRegistrationResponse(saved, order);
    }

    @Transactional
    public FinalizeRegistrationResponse finalizeRegistration(Long applicationId, String actorUsername) {
        AdmissionApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admission application not found."));

        // Idempotent guard if already finalized
        if ("ENROLLED".equalsIgnoreCase(app.getStatus()) && app.getEnrolledStudentId() != null) {
            return new FinalizeRegistrationResponse(
                    app.getId(),
                    app.getEnrolledStudentId(),
                    app.getApplicantName(),
                    app.getEmail(),
                    app.getPhone(),
                    app.getDepartment(),
                    app.getAdmissionYear(),
                    app.getAdmissionType(),
                    app.getRegistrationFeeAmount() == null ? REGISTRATION_FEE_INR : app.getRegistrationFeeAmount(),
                    app.getReceiptNo(),
                    app.getRazorpayOrderId(),
                    app.getRazorpayPaymentId(),
                    null,
                    "/student-onboarding",
                    null,
                    true
            );
        }

        if (app.getRazorpayOrderId() == null || app.getRazorpayOrderId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No Razorpay order found for this admission.");
        }

        PaymentTransaction tx = paymentTransactionRepository.findByRazorpayOrderId(app.getRazorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order has not been paid yet."));

        if (!"CAPTURED".equalsIgnoreCase(tx.getStatus()) || tx.getAmountPaise() < REGISTRATION_FEE_PAISE) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED,
                    "INR 15,000 Razorpay registration payment must be captured before generating a University Register ID.");
        }

        if (userRepository.findByEmailIgnoreCase(app.getEmail()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An ERP account already uses email " + app.getEmail() + ".");
        }

        String universityId = allocateNextUniqueStudentId(app.getAdmissionYear(), app.getDepartment());

        // Rebind fee ledger & payment transaction strictly to the generated University Register ID
        tx.setStudentUsername(universityId);
        paymentTransactionRepository.save(tx);
        feeLedgerRepository.findById(tx.getDemandId()).ifPresent(ledger -> {
            ledger.setStudentId(universityId);
            feeLedgerRepository.save(ledger);
        });

        // Create student ERP account locked to STUDENT_PACKAGE until student self-onboards password + details
        String placeholderSecret = UUID.randomUUID().toString();
        User studentUser = userRepository.save(User.builder()
                .username(universityId)
                .password(passwordEncoder.encode(placeholderSecret))
                .role(Role.STUDENT)
                .name(app.getApplicantName())
                .email(app.getEmail())
                .phone(app.getPhone())
                .department(app.getDepartment())
                .accessPackage(accessPackageService.getDefaultPackageForRole(Role.STUDENT))
                .active(true)
                .build());

        studentRepository.save(Student.builder()
                .name(app.getApplicantName())
                .institutionalId(universityId)
                .applicationNumber("APP-" + app.getId())
                .admissionYear(app.getAdmissionYear())
                .branch(app.getDepartment())
                .user(studentUser)
                .cgpa(0.0)
                .feeDue(0.0)
                .attendancePercentage(100)
                .completionPercentage(0)
                .activeCoursesCount(0)
                .build());

        extendedProfileRepository.save(UserExtendedProfile.builder()
                .user(studentUser)
                .personalEmail(app.getEmail())
                .tenthScore(app.getTenthMarks())
                .twelfthScore(app.getTwelfthMarks())
                .updatedAt(LocalDateTime.now())
                .build());

        app.setStatus("ENROLLED");
        app.setPaymentStatus("PAID");
        app.setEnrolledStudentId(universityId);
        app.setRazorpayPaymentId(tx.getRazorpayPaymentId());
        app.setReceiptNo(tx.getReceiptNo());
        app.setVerifiedBy(actorUsername);
        app.setOnboardingCompleted(false);
        applicationRepository.save(app);

        StudentOnboardingService.IssuedOnboardingCode issued = onboardingService.issueCodeForStudent(studentUser, actorUsername);

        if (auditService != null) {
            auditService.record(
                    actorUsername == null ? "ADMISSION" : actorUsername,
                    Role.ADMISSION.name(),
                    ErpModule.ADMISSION,
                    "AdmissionApplication",
                    String.valueOf(app.getId()),
                    "ADMISSION_REGISTERED_STUDENT",
                    "INFO",
                    "Registered " + universityId + " (" + app.getAdmissionType() + ") after INR 15,000 Razorpay capture " + tx.getRazorpayPaymentId(),
                    "PAYMENT_PENDING",
                    universityId
            );
        }

        if (eventBusService != null) {
            eventBusService.publish(
                    DomainEventType.ADMISSION_CONFIRMED,
                    ErpModule.ADMISSION,
                    "STUDENT_RECORDS,FEES,HOSTEL",
                    universityId,
                    "{\"studentId\":\"" + universityId + "\",\"admissionType\":\"" + app.getAdmissionType() + "\",\"receiptNo\":\"" + tx.getReceiptNo() + "\"}"
            );
        }

        sendOnboardingInviteBestEffort(app.getEmail(), universityId, issued.verificationCode());

        return new FinalizeRegistrationResponse(
                app.getId(),
                universityId,
                app.getApplicantName(),
                app.getEmail(),
                app.getPhone(),
                app.getDepartment(),
                app.getAdmissionYear(),
                app.getAdmissionType(),
                REGISTRATION_FEE_INR,
                tx.getReceiptNo(),
                tx.getRazorpayOrderId(),
                tx.getRazorpayPaymentId(),
                issued.verificationCode(),
                issued.onboardingPath(),
                issued.expiresAt(),
                false
        );
    }

    @Transactional
    public StudentOnboardingService.IssuedOnboardingCode regenerateOnboardingCode(Long applicationId, String actorUsername) {
        AdmissionApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admission application not found."));
        if (app.getEnrolledStudentId() == null || app.getEnrolledStudentId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student has not been assigned a University Register ID yet.");
        }
        User studentUser = userRepository.findByUsername(app.getEnrolledStudentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Linked student user not found."));
        return onboardingService.issueCodeForStudent(studentUser, actorUsername);
    }

    private String allocateNextUniqueStudentId(int year, String department) {
        for (int attempt = 0; attempt < 25; attempt++) {
            String candidate = idService.nextStudentId(year, department);
            if (userRepository.findByUsername(candidate).isEmpty()
                    && studentRepository.findByInstitutionalId(candidate).isEmpty()) {
                return candidate;
            }
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Unable to allocate a unique University Register ID.");
    }

    private String normalizeAdmissionType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Admission type (JEE, 12TH, ENTRANCE_TEST, or MANAGEMENT) is required.");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        if (!ADMISSION_TYPES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Admission type must be one of JEE, 12TH, ENTRANCE_TEST, or MANAGEMENT.");
        }
        return normalized;
    }

    private void sendOnboardingInviteBestEffort(String toEmail, String universityId, String verificationCode) {
        if (mailSender == null || mailHost == null || mailHost.isBlank() || toEmail == null || toEmail.isBlank()) {
            return;
        }
        try {
            String baseUrl = frontendUrl == null ? "http://localhost:5173" : frontendUrl.replaceAll("/+$", "");
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(toEmail);
            msg.setSubject("KL University ERP - University Register ID & Student Onboarding");
            msg.setText("Welcome to KL University!\n\n"
                    + "Your University Register ID: " + universityId + "\n"
                    + "Single-Use Verification Code: " + verificationCode + "\n"
                    + "Student Onboarding Link: " + baseUrl + "/student-onboarding\n\n"
                    + "Open the link, enter your University Register ID and verification code, update your personal/family/academic details, and set your ERP login password.");
            mailSender.send(msg);
        } catch (MailException ignored) {
            // Best-effort email: Admission Officer also receives the code immediately in the UI
        }
    }

    private static String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record DepartmentCodeDto(String department, String code) {}

    public record AdmissionMetadataResponse(
            double registrationFeeInr,
            List<String> admissionTypes,
            List<DepartmentCodeDto> departments,
            String sharedOnboardingPath,
            String idFormatDescription
    ) {}

    public record RegisterStudentRequest(
            String applicantName,
            String phone,
            String email,
            String department,
            Integer admissionYear,
            String admissionType,
            String tenthMarks,
            String twelfthMarks,
            Double entranceScore
    ) {}

    public record InitiateRegistrationResponse(
            AdmissionApplication application,
            RazorpayService.CreateOrderResult order
    ) {}

    public record FinalizeRegistrationResponse(
            Long applicationId,
            String universityId,
            String studentName,
            String email,
            String phone,
            String department,
            Integer admissionYear,
            String admissionType,
            double amountPaidInr,
            String receiptNo,
            String razorpayOrderId,
            String razorpayPaymentId,
            String verificationCode,
            String onboardingPath,
            Instant expiresAt,
            boolean alreadyFinalized
    ) {}

    public record AdmissionApplicationView(
            Long id,
            String applicantName,
            String phone,
            String email,
            String department,
            Integer admissionYear,
            String admissionType,
            String tenthMarks,
            String twelfthMarks,
            Double entranceScore,
            Double registrationFeeAmount,
            String paymentStatus,
            String razorpayOrderId,
            String razorpayPaymentId,
            String receiptNo,
            String status,
            String registeredBy,
            String enrolledStudentId,
            boolean onboardingCompleted,
            boolean hasActiveVerificationCode,
            String verificationCodeHint,
            LocalDateTime createdAt
    ) {}
}
