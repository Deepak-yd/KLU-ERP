package com.nexus.backend.service;

import com.nexus.backend.admissions.AdmissionApplication;
import com.nexus.backend.admissions.AdmissionApplicationRepository;
import com.nexus.backend.controller.ProfileController;
import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.model.*;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class StudentOnboardingService {

    private static final Duration CODE_LIFETIME = Duration.ofDays(7);
    private static final int MIN_PASSWORD_LENGTH = 6;
    private static final char[] CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final String SHARED_ONBOARDING_PATH = "/student-onboarding";

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final UserExtendedProfileRepository extendedProfileRepository;
    private final StudentOnboardingTokenRepository tokenRepository;
    private final AdmissionApplicationRepository applicationRepository;
    private final AccessPackageService accessPackageService;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Autowired
    public StudentOnboardingService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            UserExtendedProfileRepository extendedProfileRepository,
            StudentOnboardingTokenRepository tokenRepository,
            AdmissionApplicationRepository applicationRepository,
            AccessPackageService accessPackageService,
            PasswordEncoder passwordEncoder,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.extendedProfileRepository = extendedProfileRepository;
        this.tokenRepository = tokenRepository;
        this.applicationRepository = applicationRepository;
        this.accessPackageService = accessPackageService;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional
    public IssuedOnboardingCode issueCodeForStudent(User user, String actorUsername) {
        if (user == null || user.getId() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student user not found.");
        }
        if (user.getRole() != Role.STUDENT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Onboarding codes can only be issued for STUDENT accounts.");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot issue an onboarding code for an inactive account.");
        }

        Instant now = Instant.now();
        // Invalidate any prior unused codes so only the newest single-use code works
        List<StudentOnboardingToken> priorUnused = tokenRepository.findByUserIdAndUsedAtIsNull(user.getId());
        for (StudentOnboardingToken old : priorUnused) {
            old.setUsedAt(now);
        }
        if (!priorUnused.isEmpty()) {
            tokenRepository.saveAll(priorUnused);
        }

        String rawCode = generateDisplayCode();
        String normalized = normalizeCode(rawCode);
        String hint = "KLU-****" + normalized.substring(normalized.length() - 3);
        Instant expiresAt = now.plus(CODE_LIFETIME);

        tokenRepository.save(StudentOnboardingToken.builder()
                .user(user)
                .universityId(user.getUsername())
                .codeHash(hashCode(normalized))
                .codeHint(hint)
                .issuedBy(actorUsername == null ? "ADMIN" : actorUsername)
                .createdAt(now)
                .expiresAt(expiresAt)
                .build());

        applicationRepository.findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(user.getUsername())
                .ifPresent(app -> {
                    if (app.isOnboardingCompleted()) {
                        app.setOnboardingCompleted(false);
                        applicationRepository.save(app);
                    }
                });

        if (auditService != null) {
            auditService.record(
                    actorUsername == null ? "ADMIN" : actorUsername,
                    "ADMISSION",
                    ErpModule.USER_CONFIG,
                    "StudentOnboardingToken",
                    user.getUsername(),
                    "ISSUE_ONBOARDING_CODE",
                    "INFO",
                    "Issued single-use onboarding code (" + hint + ") for " + user.getUsername(),
                    null,
                    hint
            );
        }

        return new IssuedOnboardingCode(
                user.getId(),
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                user.getDepartment(),
                rawCode,
                hint,
                SHARED_ONBOARDING_PATH,
                expiresAt
        );
    }

    @Transactional(readOnly = true)
    public OnboardingVerifyResponse verify(String universityId, String verificationCode) {
        StudentOnboardingToken token = validateToken(universityId, verificationCode);
        User user = token.getUser();
        Student student = studentRepository.findByUser(user)
                .or(() -> studentRepository.findByInstitutionalId(user.getUsername()))
                .orElse(null);

        AccessPackage pkg = user.getAccessPackage() != null
                ? user.getAccessPackage()
                : (accessPackageService == null ? null : accessPackageService.getDefaultPackageForRole(Role.STUDENT));

        UserExtendedProfile extended = user.getId() == null
                ? null
                : extendedProfileRepository.findByUserId(user.getId()).orElse(null);
        ProfileResponse.ExtendedProfileDto details = ProfileController.toExtendedDto(extended);

        AdmissionApplication app = applicationRepository
                .findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(user.getUsername())
                .orElse(null);

        return new OnboardingVerifyResponse(
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                student != null && student.getBranch() != null ? student.getBranch() : user.getDepartment(),
                student == null ? null : student.getAdmissionYear(),
                user.getRole().name(),
                pkg == null ? "Student Package" : pkg.getName(),
                app == null ? null : app.getAdmissionType(),
                app == null ? null : app.getReceiptNo(),
                details,
                token.getExpiresAt()
        );
    }

    @Transactional
    public OnboardingSubmitResponse submit(OnboardingSubmitRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Onboarding form data is required.");
        }
        StudentOnboardingToken token = validateToken(request.universityId(), request.verificationCode());
        User user = token.getUser();

        if (isBlank(request.newPassword()) || request.newPassword().trim().length() < MIN_PASSWORD_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Please choose an ERP password of at least " + MIN_PASSWORD_LENGTH + " characters.");
        }
        if (isBlank(request.phone())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phone number is required.");
        }
        if (isBlank(request.email()) || !request.email().trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid email address.");
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(existing -> {
            if (!Objects.equals(existing.getId(), user.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "That email address is already registered to another ERP account.");
            }
        });

        String updatedName = !isBlank(request.name()) ? request.name().trim() : user.getName();
        user.setName(updatedName);
        user.setEmail(normalizedEmail);
        user.setPhone(request.phone().trim());
        user.setPassword(passwordEncoder.encode(request.newPassword().trim()));
        userRepository.save(user);

        Student student = studentRepository.findByUser(user)
                .or(() -> studentRepository.findByInstitutionalId(user.getUsername()))
                .orElse(null);
        if (student != null) {
            student.setName(updatedName);
            studentRepository.save(student);
        }

        UserExtendedProfile profile = extendedProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> UserExtendedProfile.builder().user(user).build());
        ProfileResponse.ExtendedProfileDto ext = request.extendedProfile();
        if (ext != null) {
            profile.setGender(trimToNull(ext.gender()));
            profile.setDateOfBirth(trimToNull(ext.dateOfBirth()));
            profile.setBloodGroup(trimToNull(ext.bloodGroup()));
            profile.setNationality(trimToNull(ext.nationality()));
            profile.setMotherTongue(trimToNull(ext.motherTongue()));
            profile.setCategory(trimToNull(ext.category()));

            profile.setCurrentAddress(trimToNull(ext.currentAddress()));
            profile.setPermanentAddress(trimToNull(ext.permanentAddress()));
            profile.setCity(trimToNull(ext.city()));
            profile.setState(trimToNull(ext.state()));
            profile.setPostalCode(trimToNull(ext.postalCode()));
            profile.setCountry(trimToNull(ext.country()));

            profile.setAlternatePhone(trimToNull(ext.alternatePhone()));
            profile.setPersonalEmail(isBlank(ext.personalEmail()) ? normalizedEmail : ext.personalEmail().trim().toLowerCase(Locale.ROOT));
            profile.setEmergencyContactName(trimToNull(ext.emergencyContactName()));
            profile.setEmergencyContactPhone(trimToNull(ext.emergencyContactPhone()));
            profile.setEmergencyContactRelation(trimToNull(ext.emergencyContactRelation()));

            profile.setNationalIdNumber(trimToNull(ext.nationalIdNumber()));
            profile.setPanNumber(trimToNull(ext.panNumber()));
            profile.setPassportNumber(trimToNull(ext.passportNumber()));
            profile.setAbcId(trimToNull(ext.abcId()));

            profile.setFatherName(trimToNull(ext.fatherName()));
            profile.setFatherPhone(trimToNull(ext.fatherPhone()));
            profile.setFatherOccupation(trimToNull(ext.fatherOccupation()));
            profile.setMotherName(trimToNull(ext.motherName()));
            profile.setMotherPhone(trimToNull(ext.motherPhone()));
            profile.setGuardianName(trimToNull(ext.guardianName()));
            profile.setGuardianPhone(trimToNull(ext.guardianPhone()));

            profile.setHighestDegree(trimToNull(ext.highestDegree()));
            profile.setSpecialization(trimToNull(ext.specialization()));
            profile.setPreviousInstitution(trimToNull(ext.previousInstitution()));
            profile.setTenthSchool(trimToNull(ext.tenthSchool()));
            profile.setTenthBoard(trimToNull(ext.tenthBoard()));
            profile.setTenthYear(trimToNull(ext.tenthYear()));
            profile.setTenthScore(trimToNull(ext.tenthScore()));
            profile.setTwelfthCollege(trimToNull(ext.twelfthCollege()));
            profile.setTwelfthBoard(trimToNull(ext.twelfthBoard()));
            profile.setTwelfthYear(trimToNull(ext.twelfthYear()));
            profile.setTwelfthScore(trimToNull(ext.twelfthScore()));
        } else if (isBlank(profile.getPersonalEmail())) {
            profile.setPersonalEmail(normalizedEmail);
        }
        profile.setUpdatedAt(LocalDateTime.now());
        extendedProfileRepository.save(profile);

        // Mark token single-use consumed
        Instant now = Instant.now();
        List<StudentOnboardingToken> openTokens = tokenRepository.findByUserIdAndUsedAtIsNull(user.getId());
        for (StudentOnboardingToken t : openTokens) {
            t.setUsedAt(now);
        }
        token.setUsedAt(now);
        tokenRepository.saveAll(openTokens.isEmpty() ? List.of(token) : openTokens);

        applicationRepository.findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(user.getUsername())
                .ifPresent(app -> {
                    app.setOnboardingCompleted(true);
                    app.setEmail(normalizedEmail);
                    app.setPhone(request.phone().trim());
                    applicationRepository.save(app);
                });

        if (auditService != null) {
            auditService.record(
                    user.getUsername(),
                    Role.STUDENT.name(),
                    ErpModule.STUDENT_RECORDS,
                    "StudentOnboarding",
                    user.getUsername(),
                    "STUDENT_ONBOARDING_SUBMITTED",
                    "INFO",
                    "Student " + user.getUsername() + " completed profile onboarding & password activation via single-use code",
                    "PENDING",
                    "COMPLETED"
            );
        }

        AccessPackage pkg = user.getAccessPackage() != null
                ? user.getAccessPackage()
                : (accessPackageService == null ? null : accessPackageService.getDefaultPackageForRole(Role.STUDENT));

        return new OnboardingSubmitResponse(
                user.getUsername(),
                user.getName(),
                user.getEmail(),
                student != null && student.getBranch() != null ? student.getBranch() : user.getDepartment(),
                student == null ? null : student.getAdmissionYear(),
                pkg == null ? "Student Package" : pkg.getName(),
                now,
                "Profile details updated and ERP password activated for University ID " + user.getUsername() + "."
        );
    }

    @Transactional(readOnly = true)
    public Map<Long, OnboardingStatusSummary> statusByUserId() {
        Instant now = Instant.now();
        Map<Long, List<StudentOnboardingToken>> grouped = new HashMap<>();
        for (StudentOnboardingToken t : tokenRepository.findAll()) {
            if (t.getUser() != null && t.getUser().getId() != null) {
                grouped.computeIfAbsent(t.getUser().getId(), ignored -> new ArrayList<>()).add(t);
            }
        }
        Map<String, AdmissionApplication> appsByUniId = new HashMap<>();
        for (AdmissionApplication app : applicationRepository.findAllByOrderByCreatedAtDesc()) {
            if (app.getEnrolledStudentId() != null) {
                appsByUniId.putIfAbsent(app.getEnrolledStudentId().toUpperCase(Locale.ROOT), app);
            }
        }

        Map<Long, OnboardingStatusSummary> result = new HashMap<>();
        for (User student : userRepository.findByRole(Role.STUDENT)) {
            List<StudentOnboardingToken> tokens = new ArrayList<>(grouped.getOrDefault(student.getId(), List.of()));
            tokens.sort(Comparator.comparing(StudentOnboardingToken::getCreatedAt).reversed());
            StudentOnboardingToken active = tokens.stream().filter(t -> t.isUsableAt(now)).findFirst().orElse(null);
            boolean anyUsed = tokens.stream().anyMatch(t -> t.getUsedAt() != null);
            AdmissionApplication app = appsByUniId.get(student.getUsername().toUpperCase(Locale.ROOT));
            boolean completed = (app != null && app.isOnboardingCompleted()) || (active == null && anyUsed);
            result.put(student.getId(), new OnboardingStatusSummary(
                    completed,
                    active != null,
                    active == null ? null : active.getCodeHint(),
                    active == null ? null : active.getExpiresAt()
            ));
        }
        return result;
    }

    private StudentOnboardingToken validateToken(String universityId, String verificationCode) {
        if (isBlank(universityId) || isBlank(verificationCode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University Register ID and verification code are required.");
        }
        String normalizedId = universityId.trim();
        String normalizedCode = normalizeCode(verificationCode);
        String codeHash = hashCode(normalizedCode);

        StudentOnboardingToken token = tokenRepository
                .findTopByUniversityIdIgnoreCaseAndCodeHashOrderByCreatedAtDesc(normalizedId, codeHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Invalid University Register ID or verification code."
                ));

        Instant now = Instant.now();
        if (token.getUsedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "This verification code has already been used. Contact Admissions or Admin for a new code if edits are needed."
            );
        }
        if (token.getExpiresAt() == null || !token.getExpiresAt().isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "This verification code has expired. Please request a fresh verification code from Admissions or Admin."
            );
        }

        User user = token.getUser();
        if (user == null || user.getRole() != Role.STUDENT || !user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Student account is inactive or unavailable for onboarding.");
        }
        if (user.isSuspended()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Suspended accounts cannot modify details via onboarding.");
        }
        return token;
    }

    private String generateDisplayCode() {
        StringBuilder sb = new StringBuilder(11);
        sb.append("KLU-");
        for (int i = 0; i < 8; i++) {
            sb.append(CODE_ALPHABET[secureRandom.nextInt(CODE_ALPHABET.length)]);
        }
        return sb.toString();
    }

    private static String normalizeCode(String raw) {
        return raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT).replaceAll("[\\s-]+", "");
    }

    private static String hashCode(String normalizedCode) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(normalizedCode.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable.", ex);
        }
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public record IssuedOnboardingCode(
            Long userId,
            String universityId,
            String studentName,
            String email,
            String department,
            String verificationCode,
            String codeHint,
            String onboardingPath,
            Instant expiresAt
    ) {}

    public record OnboardingStatusSummary(
            boolean onboardingCompleted,
            boolean hasActiveCode,
            String codeHint,
            Instant expiresAt
    ) {}

    public record OnboardingVerifyResponse(
            String universityId,
            String name,
            String email,
            String phone,
            String department,
            Integer admissionYear,
            String role,
            String packageName,
            String admissionType,
            String receiptNo,
            ProfileResponse.ExtendedProfileDto extendedProfile,
            Instant expiresAt
    ) {}

    public record OnboardingSubmitRequest(
            String universityId,
            String verificationCode,
            String name,
            String email,
            String phone,
            String newPassword,
            ProfileResponse.ExtendedProfileDto extendedProfile
    ) {}

    public record OnboardingSubmitResponse(
            String universityId,
            String name,
            String email,
            String department,
            Integer admissionYear,
            String packageName,
            Instant submittedAt,
            String message
    ) {}
}
