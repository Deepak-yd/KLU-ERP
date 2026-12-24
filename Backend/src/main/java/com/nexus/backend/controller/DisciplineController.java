package com.nexus.backend.controller;

import com.nexus.backend.dto.ProfileResponse;
import com.nexus.backend.model.DisciplineIssue;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.model.UserExtendedProfile;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.DisciplineIssueRepository;
import com.nexus.backend.repository.UserExtendedProfileRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/discipline")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMIN')")
public class DisciplineController {

    private final DisciplineIssueRepository disciplineRepository;
    private final UserExtendedProfileRepository extendedProfileRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public DisciplineController(
            DisciplineIssueRepository disciplineRepository,
            UserExtendedProfileRepository extendedProfileRepository,
            UserRepository userRepository,
            AuditService auditService
    ) {
        this.disciplineRepository = disciplineRepository;
        this.extendedProfileRepository = extendedProfileRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ProfileResponse.DisciplineIssueView> listIssues(@RequestParam(required = false) Long userId) {
        List<DisciplineIssue> issues = userId == null
                ? disciplineRepository.findAllByOrderByCreatedAtDesc()
                : disciplineRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return issues.stream().map(ProfileController::toDisciplineView).toList();
    }

    @PostMapping
    @Transactional
    public ProfileResponse.DisciplineIssueView createIssue(
            @RequestBody CreateDisciplineRequest request,
            @AuthenticationPrincipal UserDetails actor
    ) {
        if (request == null || request.userId() == null || request.title() == null || request.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID and issue title are required.");
        }
        User target = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Target user not found."));

        if (request.applySuspension() && actor != null && actor.getUsername().equalsIgnoreCase(target.getUsername())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot suspend your own active administrator account.");
        }
        if (request.applySuspension() && target.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The last administrator cannot be suspended.");
        }

        LocalDateTime now = LocalDateTime.now();
        String actorName = actor == null ? "ADMIN" : actor.getUsername();

        DisciplineIssue issue = disciplineRepository.save(DisciplineIssue.builder()
                .user(target)
                .title(request.title().trim())
                .category(blankDefault(request.category(), "CONDUCT"))
                .severity(blankDefault(request.severity(), request.applySuspension() ? "HIGH" : "MEDIUM"))
                .description(request.description())
                .actionTaken(blankDefault(request.actionTaken(), request.applySuspension() ? "ERP View-Only Suspension Applied" : "Formal Warning Logged"))
                .triggersSuspension(request.applySuspension())
                .suspendedUntil(request.suspendedUntil())
                .status(request.applySuspension() ? "SUSPENDED" : "OPEN")
                .issuedBy(actorName)
                .createdAt(now)
                .build());

        if (request.applySuspension()) {
            target.setSuspended(true);
            target.setSuspensionReason(request.description() != null && !request.description().isBlank()
                    ? request.description().trim()
                    : request.title().trim());
            target.setSuspendedAt(now);
            target.setSuspendedUntil(request.suspendedUntil());
            target.setSuspendedBy(actorName);
            userRepository.save(target);
        }

        auditService.record(
                actorName,
                "ADMIN",
                ErpModule.USER_CONFIG,
                "DisciplineIssue",
                String.valueOf(issue.getId()),
                request.applySuspension() ? "SUSPEND_USER" : "LOG_DISCIPLINE_ISSUE",
                request.applySuspension() ? "CRITICAL" : "WARNING",
                issue.getTitle() + " for " + target.getUsername(),
                null,
                issue.getStatus()
        );

        return ProfileController.toDisciplineView(issue);
    }

    @PostMapping("/{id}/resolve")
    @Transactional
    public ProfileResponse.DisciplineIssueView resolveIssue(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails actor
    ) {
        DisciplineIssue issue = disciplineRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Discipline issue not found."));
        String actorName = actor == null ? "ADMIN" : actor.getUsername();

        issue.setStatus("RESOLVED");
        issue.setResolvedAt(LocalDateTime.now());
        disciplineRepository.save(issue);

        User target = issue.getUser();
        if (target != null) {
            boolean stillSuspended = disciplineRepository.findByUserIdOrderByCreatedAtDesc(target.getId()).stream()
                    .anyMatch(other -> other.isTriggersSuspension() && !"RESOLVED".equalsIgnoreCase(other.getStatus()));
            if (!stillSuspended && target.isSuspended()) {
                clearUserSuspension(target);
            }
        }

        auditService.record(
                actorName,
                "ADMIN",
                ErpModule.USER_CONFIG,
                "DisciplineIssue",
                String.valueOf(issue.getId()),
                "RESOLVE_DISCIPLINE_ISSUE",
                "INFO",
                "Resolved issue for " + (target == null ? id : target.getUsername()),
                "OPEN",
                "RESOLVED"
        );
        return ProfileController.toDisciplineView(issue);
    }

    @PostMapping("/users/{userId}/suspend")
    @Transactional
    public Map<String, Object> suspendUser(
            @PathVariable Long userId,
            @RequestBody(required = false) SuspendRequest request,
            @AuthenticationPrincipal UserDetails actor
    ) {
        String reason = request != null && request.reason() != null && !request.reason().isBlank()
                ? request.reason().trim()
                : "Administrative suspension — ERP locked to view-only mode.";
        ProfileResponse.DisciplineIssueView created = createIssue(
                new CreateDisciplineRequest(
                        userId,
                        "Account Suspension (View-Only Lock)",
                        "SUSPENSION",
                        "CRITICAL",
                        reason,
                        "ERP features restricted to view-only",
                        true,
                        request == null ? null : request.suspendedUntil()
                ),
                actor
        );
        return Map.of("suspended", true, "issue", created);
    }

    @PostMapping("/users/{userId}/lift-suspension")
    @Transactional
    public Map<String, Object> liftSuspension(
            @PathVariable Long userId,
            @AuthenticationPrincipal UserDetails actor
    ) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        String actorName = actor == null ? "ADMIN" : actor.getUsername();

        List<DisciplineIssue> issues = disciplineRepository.findByUserIdOrderByCreatedAtDesc(userId);
        LocalDateTime now = LocalDateTime.now();
        for (DisciplineIssue issue : issues) {
            if (issue.isTriggersSuspension() && !"RESOLVED".equalsIgnoreCase(issue.getStatus())) {
                issue.setStatus("RESOLVED");
                issue.setResolvedAt(now);
                disciplineRepository.save(issue);
            }
        }
        clearUserSuspension(target);

        auditService.record(
                actorName,
                "ADMIN",
                ErpModule.USER_CONFIG,
                "User",
                String.valueOf(target.getId()),
                "LIFT_SUSPENSION",
                "INFO",
                "Lifted suspension for " + target.getUsername(),
                "SUSPENDED",
                "CLEAR"
        );
        return Map.of("suspended", false, "username", target.getUsername());
    }

    @GetMapping("/users/{userId}/extended-profile")
    @Transactional(readOnly = true)
    public ProfileResponse.ExtendedProfileDto getUserExtendedProfile(@PathVariable Long userId) {
        userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        return ProfileController.toExtendedDto(extendedProfileRepository.findByUserId(userId).orElse(null));
    }

    @PutMapping("/users/{userId}/extended-profile")
    @Transactional
    public ProfileResponse.ExtendedProfileDto updateUserExtendedProfile(
            @PathVariable Long userId,
            @RequestBody ProfileResponse.ExtendedProfileDto payload,
            @AuthenticationPrincipal UserDetails actor
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        UserExtendedProfile profile = extendedProfileRepository.findByUserId(userId)
                .orElseGet(() -> UserExtendedProfile.builder().user(user).build());

        profile.setGender(trim(payload.gender()));
        profile.setDateOfBirth(trim(payload.dateOfBirth()));
        profile.setBloodGroup(trim(payload.bloodGroup()));
        profile.setNationality(trim(payload.nationality()));
        profile.setMotherTongue(trim(payload.motherTongue()));
        profile.setCategory(trim(payload.category()));

        profile.setCurrentAddress(trim(payload.currentAddress()));
        profile.setPermanentAddress(trim(payload.permanentAddress()));
        profile.setCity(trim(payload.city()));
        profile.setState(trim(payload.state()));
        profile.setPostalCode(trim(payload.postalCode()));
        profile.setCountry(trim(payload.country()));

        profile.setAlternatePhone(trim(payload.alternatePhone()));
        profile.setPersonalEmail(trim(payload.personalEmail()));
        profile.setEmergencyContactName(trim(payload.emergencyContactName()));
        profile.setEmergencyContactPhone(trim(payload.emergencyContactPhone()));
        profile.setEmergencyContactRelation(trim(payload.emergencyContactRelation()));

        profile.setNationalIdNumber(trim(payload.nationalIdNumber()));
        profile.setPanNumber(trim(payload.panNumber()));
        profile.setPassportNumber(trim(payload.passportNumber()));
        profile.setAbcId(trim(payload.abcId()));

        profile.setFatherName(trim(payload.fatherName()));
        profile.setFatherPhone(trim(payload.fatherPhone()));
        profile.setFatherOccupation(trim(payload.fatherOccupation()));
        profile.setMotherName(trim(payload.motherName()));
        profile.setMotherPhone(trim(payload.motherPhone()));
        profile.setGuardianName(trim(payload.guardianName()));
        profile.setGuardianPhone(trim(payload.guardianPhone()));

        profile.setTenthSchool(trim(payload.tenthSchool()));
        profile.setTenthBoard(trim(payload.tenthBoard()));
        profile.setTenthYear(trim(payload.tenthYear()));
        profile.setTenthScore(trim(payload.tenthScore()));
        profile.setTwelfthCollege(trim(payload.twelfthCollege()));
        profile.setTwelfthBoard(trim(payload.twelfthBoard()));
        profile.setTwelfthYear(trim(payload.twelfthYear()));
        profile.setTwelfthScore(trim(payload.twelfthScore()));
        profile.setHighestDegree(trim(payload.highestDegree()));
        profile.setSpecialization(trim(payload.specialization()));
        profile.setPreviousInstitution(trim(payload.previousInstitution()));
        profile.setUpdatedAt(LocalDateTime.now());

        extendedProfileRepository.save(profile);

        auditService.record(
                actor == null ? "ADMIN" : actor.getUsername(),
                "ADMIN",
                ErpModule.USER_CONFIG,
                "UserExtendedProfile",
                String.valueOf(userId),
                "UPDATE_EXTENDED_PROFILE",
                "INFO",
                "Updated extended profile information for " + user.getUsername(),
                null,
                null
        );
        return ProfileController.toExtendedDto(profile);
    }

    private void clearUserSuspension(User user) {
        user.setSuspended(false);
        user.setSuspensionReason(null);
        user.setSuspendedAt(null);
        user.setSuspendedUntil(null);
        user.setSuspendedBy(null);
        userRepository.save(user);
    }

    private String blankDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim().toUpperCase();
    }

    private String trim(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record CreateDisciplineRequest(
            Long userId,
            String title,
            String category,
            String severity,
            String description,
            String actionTaken,
            boolean applySuspension,
            LocalDateTime suspendedUntil
    ) {}

    public record SuspendRequest(String reason, LocalDateTime suspendedUntil) {}
}
