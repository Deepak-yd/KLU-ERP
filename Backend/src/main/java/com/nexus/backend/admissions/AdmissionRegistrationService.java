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
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdmissionRegistrationService {

    public static final double REGISTRATION_FEE_INR = 15000.0;
    public static final long REGISTRATION_FEE_PAISE = 1_500_000L;
    private static final List<String> ADMISSION_TYPES = List.of("12TH", "JEE", "MANAGEMENT");
    private static final List<String> ACCEPTED_ADMISSION_TYPES = List.of("12TH", "JEE", "MANAGEMENT", "ENTRANCE_TEST");
    private static final Set<String> ALLOWED_DOC_EXTENSIONS = Set.of(".pdf", ".png", ".jpg", ".jpeg", ".webp");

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

    @Value("${app.admission-upload.dir:uploads/admissions}")
    private String admissionUploadDir = "uploads/admissions";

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
                .map(app -> toView(app, statusByUsername))
                .toList();
    }

    private AdmissionApplicationView toView(
            AdmissionApplication app,
            Map<String, StudentOnboardingService.OnboardingStatusSummary> statusByUsername
    ) {
        StudentOnboardingService.OnboardingStatusSummary st = app.getEnrolledStudentId() == null || statusByUsername == null
                ? null
                : statusByUsername.get(app.getEnrolledStudentId().toUpperCase(Locale.ROOT));
        PaymentTransaction capturedTx = app.getRazorpayOrderId() == null ? null
                : paymentTransactionRepository.findByRazorpayOrderId(app.getRazorpayOrderId())
                        .filter(t -> "CAPTURED".equals(t.getStatus()) && t.getAmountPaise() == REGISTRATION_FEE_PAISE)
                        .orElse(null);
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
                capturedTx == null ? app.getPaymentStatus() : "PAID",
                app.getRazorpayOrderId(),
                capturedTx == null ? app.getRazorpayPaymentId() : capturedTx.getRazorpayPaymentId(),
                capturedTx == null ? app.getReceiptNo() : capturedTx.getReceiptNo(),
                app.getStatus(),
                app.getRegisteredBy(),
                app.getVerifiedBy(),
                app.getMeritRank(),
                app.getEnrolledStudentId(),
                app.isOnboardingCompleted() || (st != null && st.onboardingCompleted()),
                st != null && st.hasActiveCode(),
                st == null ? null : st.codeHint(),
                app.getMarksheetStoredName() != null && !app.getMarksheetStoredName().isBlank(),
                app.getMarksheetOriginalName(),
                app.getAadhaarStoredName() != null && !app.getAadhaarStoredName().isBlank(),
                app.getAadhaarOriginalName(),
                app.getCreatedAt()
        );
    }

    @Transactional
    public AdmissionApplication submitApplication(RegisterStudentRequest request, String actorUsername) {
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
        if (applicationRepository.existsByEmailIgnoreCaseAndStatusIn(email,List.of("APPLIED","DOCS_VERIFIED","MERIT_APPROVED","PAYMENT_PENDING","ENROLLED"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"An active application already uses this email.");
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
                .paymentStatus("NOT_INVOICED")
                .status("APPLIED")
                .registeredBy(actorUsername)
                .onboardingCompleted(false)
                .createdAt(now)
                .build());

        auditService.record(actorUsername, "ADMISSION", ErpModule.ADMISSION,"AdmissionApplication",String.valueOf(app.getId()),"SUBMIT_APPLICATION","INFO","Applicant submitted for manual review",null,"APPLIED");
        return app;
    }

    private AdmissionApplication lockApplication(Long id){
        return applicationRepository.lockById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Admission application not found."));
    }

    @Transactional
    public AdmissionApplication verifyApplication(Long id, String actor, ReviewRequest review){
        AdmissionApplication app=lockApplication(id);
        if(!"APPLIED".equals(app.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Only submitted applications can be verified.");
        if(review==null||!review.identityReviewed()||!review.academicsReviewed()||!review.eligibilityReviewed()||review.note()==null||review.note().trim().length()<8)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Record identity, academic and eligibility review and an evidence note.");
        if(app.getPhone()==null||app.getTenthMarks()==null||app.getTwelfthMarks()==null||app.getAdmissionType()==null)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Incomplete application; complete applicant details first.");
        app.setStatus("DOCS_VERIFIED");
        app.setVerifiedBy(actor);
        auditService.record(actor,"ADMISSION",ErpModule.ADMISSION,"AdmissionApplication",String.valueOf(id),"VERIFY_DOCUMENTS","INFO",review.note(),"APPLIED","DOCS_VERIFIED");
        return applicationRepository.save(app);
    }

    @Transactional
    public AdmissionApplication approveMerit(Long id,int rank,String actor){
        AdmissionApplication app=lockApplication(id);
        if(!"DOCS_VERIFIED".equals(app.getStatus()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Document and eligibility review is required before approval.");
        if(rank<1)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Merit rank must be positive.");
        if(actor.equalsIgnoreCase(app.getVerifiedBy()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"A different authorized officer must approve the verified application.");
        app.setMeritRank(rank);
        app.setStatus("MERIT_APPROVED");
        auditService.record(actor,"ADMISSION",ErpModule.ADMISSION,"AdmissionApplication",String.valueOf(id),"APPROVE_ADMISSION","INFO","Merit rank "+rank,"DOCS_VERIFIED","MERIT_APPROVED");
        return applicationRepository.save(app);
    }

    @Transactional
    public AdmissionApplicationView uploadDocuments(
            Long id,
            MultipartFile marksheet,
            MultipartFile aadhaar,
            String actorUsername
    ) {
        AdmissionApplication app = lockApplication(id);
        if ("REJECTED".equalsIgnoreCase(app.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot upload documents for a rejected application.");
        }
        boolean hasMarksheet = marksheet != null && !marksheet.isEmpty();
        boolean hasAadhaar = aadhaar != null && !aadhaar.isEmpty();
        if (!hasMarksheet && !hasAadhaar) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attach a marksheet or Aadhaar card file to upload.");
        }

        List<String> uploadedLabels = new ArrayList<>();
        if (hasMarksheet) {
            StoredFileMeta meta = storeDocument(marksheet, "marksheet-" + app.getId());
            deleteStoredDocumentIfPresent(app.getMarksheetStoredName());
            app.setMarksheetOriginalName(meta.originalName());
            app.setMarksheetStoredName(meta.storedName());
            app.setMarksheetContentType(meta.contentType());
            uploadedLabels.add("marksheet");
        }
        if (hasAadhaar) {
            StoredFileMeta meta = storeDocument(aadhaar, "aadhaar-" + app.getId());
            deleteStoredDocumentIfPresent(app.getAadhaarStoredName());
            app.setAadhaarOriginalName(meta.originalName());
            app.setAadhaarStoredName(meta.storedName());
            app.setAadhaarContentType(meta.contentType());
            uploadedLabels.add("aadhaar");
        }

        AdmissionApplication saved = applicationRepository.save(app);
        auditService.record(
                actorUsername, "ADMISSION", ErpModule.ADMISSION,
                "AdmissionApplication", String.valueOf(id), "UPLOAD_DOCUMENTS", "INFO",
                "Uploaded " + String.join(", ", uploadedLabels),
                null, saved.getStatus()
        );
        return toView(saved, null);
    }

    @Transactional(readOnly = true)
    public LoadedDocument loadDocument(Long id, String docType) {
        AdmissionApplication app = applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admission application not found."));
        String normalized = docType == null ? "" : docType.trim().toLowerCase(Locale.ROOT);
        String storedName;
        String originalName;
        String contentType;
        if ("marksheet".equals(normalized)) {
            storedName = app.getMarksheetStoredName();
            originalName = app.getMarksheetOriginalName();
            contentType = app.getMarksheetContentType();
        } else if ("aadhaar".equals(normalized) || "aadhar".equals(normalized)) {
            storedName = app.getAadhaarStoredName();
            originalName = app.getAadhaarOriginalName();
            contentType = app.getAadhaarContentType();
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Document type must be marksheet or aadhaar.");
        }

        if (storedName == null || storedName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Requested document has not been uploaded.");
        }

        Path root = Path.of(admissionUploadDir == null || admissionUploadDir.isBlank() ? "uploads/admissions" : admissionUploadDir)
                .toAbsolutePath().normalize();
        Path target = root.resolve(storedName).normalize();
        if (!target.startsWith(root) || !Files.exists(target) || !Files.isReadable(target)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stored document file is unavailable.");
        }
        try {
            Resource resource = new UrlResource(target.toUri());
            return new LoadedDocument(
                    resource,
                    originalName == null || originalName.isBlank() ? storedName : originalName,
                    contentType == null || contentType.isBlank() ? "application/octet-stream" : contentType
            );
        } catch (MalformedURLException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unable to read document resource.");
        }
    }

    private StoredFileMeta storeDocument(MultipartFile file, String prefix) {
        String originalName = Path.of(Objects.requireNonNullElse(file.getOriginalFilename(), "document.pdf"))
                .getFileName().toString();
        String ext = "";
        int dot = originalName.lastIndexOf('.');
        if (dot >= 0 && dot < originalName.length() - 1) {
            ext = originalName.substring(dot).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9.]", "");
        }
        if (!ALLOWED_DOC_EXTENSIONS.contains(ext)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only PDF, PNG, JPG, JPEG, or WEBP documents are supported.");
        }
        Path root = Path.of(admissionUploadDir == null || admissionUploadDir.isBlank() ? "uploads/admissions" : admissionUploadDir)
                .toAbsolutePath().normalize();
        String storedName = prefix + "-" + UUID.randomUUID() + ext;
        Path target = root.resolve(storedName).normalize();
        if (!target.startsWith(root)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid upload path.");
        }
        try {
            Files.createDirectories(root);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFileMeta(originalName, storedName, file.getContentType());
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded document.");
        }
    }

    private void deleteStoredDocumentIfPresent(String storedName) {
        if (storedName == null || storedName.isBlank()) return;
        Path root = Path.of(admissionUploadDir == null || admissionUploadDir.isBlank() ? "uploads/admissions" : admissionUploadDir)
                .toAbsolutePath().normalize();
        Path target = root.resolve(storedName).normalize();
        if (target.startsWith(root)) {
            try {
                Files.deleteIfExists(target);
            } catch (IOException ignored) { }
        }
    }

    @Transactional
    public InitiateRegistrationResponse beginApplicationFeePayment(Long id, String actorUsername) {
        AdmissionApplication app = lockApplication(id);
        if ("REJECTED".equalsIgnoreCase(app.getStatus()) || "ENROLLED".equalsIgnoreCase(app.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Application is not eligible for fee initiation.");
        }
        if (app.getRazorpayOrderId() != null) {
            PaymentTransaction existingTx = paymentTransactionRepository.findByRazorpayOrderId(app.getRazorpayOrderId()).orElse(null);
            if (existingTx != null && "CAPTURED".equalsIgnoreCase(existingTx.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Admission registration fee has already been paid.");
            }
            return new InitiateRegistrationResponse(
                    app,
                    razorpayService.describeOrder(app.getRazorpayOrderId(), app.getApplicantName(), app.getEmail())
            );
        }
        return createFeeOrderForApplication(app, actorUsername, "MERIT_APPROVED".equals(app.getStatus()));
    }

    @Transactional
    public InitiateRegistrationResponse beginPayment(Long id, String actorUsername) {
        AdmissionApplication app = lockApplication(id);
        if (app.getRazorpayOrderId() != null) {
            PaymentTransaction existingTx = paymentTransactionRepository.findByRazorpayOrderId(app.getRazorpayOrderId()).orElse(null);
            if (("PAYMENT_PENDING".equals(app.getStatus()) || (existingTx != null && "CAPTURED".equalsIgnoreCase(existingTx.getStatus())))) {
                return new InitiateRegistrationResponse(
                        app,
                        razorpayService.describeOrder(app.getRazorpayOrderId(), app.getApplicantName(), app.getEmail())
                );
            }
        }
        if (!"MERIT_APPROVED".equals(app.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Merit approval is required before issuing an admission fee.");
        }
        return createFeeOrderForApplication(app, actorUsername, true);
    }

    private InitiateRegistrationResponse createFeeOrderForApplication(
            AdmissionApplication app,
            String actorUsername,
            boolean moveToPaymentPending
    ) {
        LocalDateTime now = LocalDateTime.now();
        String name = app.getApplicantName();
        String email = app.getEmail();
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

        if (moveToPaymentPending) {
            app.setStatus("PAYMENT_PENDING");
        }
        app.setPaymentStatus("PENDING");
        app.setRazorpayOrderId(order.orderId());
        app.setReceiptNo(order.receiptNo());
        AdmissionApplication saved = applicationRepository.save(app);

        return new InitiateRegistrationResponse(saved, order);
    }

    @Transactional
    public FinalizeRegistrationResponse finalizeRegistration(Long applicationId, String actorUsername) {
        AdmissionApplication app = lockApplication(applicationId);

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

        boolean eligibleStatus = "PAYMENT_PENDING".equals(app.getStatus()) || "MERIT_APPROVED".equals(app.getStatus());
        if (!eligibleStatus || app.getMeritRank() == null || app.getVerifiedBy() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Application review and approval must precede enrollment.");
        }
        if (app.getRazorpayOrderId() == null || app.getRazorpayOrderId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No Razorpay order found for this admission.");
        }

        PaymentTransaction tx = paymentTransactionRepository.findByRazorpayOrderId(app.getRazorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order has not been paid yet."));

        if (!"CAPTURED".equalsIgnoreCase(tx.getStatus()) || tx.getAmountPaise() != REGISTRATION_FEE_PAISE || !("ADM-APP-"+app.getId()).equals(tx.getStudentUsername()) || !"INR".equals(tx.getCurrency())) {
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
                    "Admission type (12TH, JEE, or MANAGEMENT) is required.");
        }
        String normalized = raw.trim().toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        if (!ACCEPTED_ADMISSION_TYPES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Admission type must be one of 12TH, JEE, or MANAGEMENT.");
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

    public record ReviewRequest(boolean identityReviewed,boolean academicsReviewed,boolean eligibilityReviewed,String note) {}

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

    public record StoredFileMeta(String originalName, String storedName, String contentType) {}

    public record LoadedDocument(Resource resource, String originalName, String contentType) {}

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
            String verifiedBy,
            Integer meritRank,
            String enrolledStudentId,
            boolean onboardingCompleted,
            boolean hasActiveVerificationCode,
            String verificationCodeHint,
            boolean hasMarksheet,
            String marksheetFileName,
            boolean hasAadhaar,
            String aadhaarFileName,
            LocalDateTime createdAt
    ) {}
}
