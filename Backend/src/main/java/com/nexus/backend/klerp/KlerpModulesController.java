package com.nexus.backend.klerp;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/klerp")
@CrossOrigin(origins = "*")
public class KlerpModulesController {

    private static final Map<String, String> MODULE_HANDLER_ROLES = Map.ofEntries(
            Map.entry("CAREER_CHOICE", "ADMIN / FACULTY"),
            Map.entry("CRT", "ADMIN / FACULTY"),
            Map.entry("COUNSELLING_DIARY", "FACULTY"),
            Map.entry("CLUBS", "ADMIN / FACULTY"),
            Map.entry("FEEDBACK", "ADMIN / FACULTY"),
            Map.entry("PSYCHOMETRIC", "ADMIN / FACULTY"),
            Map.entry("REGISTRAR_OFFICE", "ADMIN"),
            Map.entry("TRANSPORT", "ADMIN / WARDEN"),
            Map.entry("TICKETING", "ADMIN / WARDEN"),
            Map.entry("TIMETABLE", "ADMIN / FACULTY"),
            Map.entry("PHD_EXIT_SURVEY", "ADMIN / FACULTY")
    );

    private final KlerpModuleEntryRepository entryRepository;
    private final NoDueClearanceRepository noDueRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    public KlerpModulesController(
            KlerpModuleEntryRepository entryRepository,
            NoDueClearanceRepository noDueRepository,
            UserRepository userRepository,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.entryRepository = entryRepository;
        this.noDueRepository = noDueRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    @GetMapping("/entries/{moduleKey}")
    @PreAuthorize("isAuthenticated()")
    public List<KlerpModuleEntry> listEntries(
            @PathVariable String moduleKey,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getCurrentUser(userDetails);
        String key = moduleKey.toUpperCase();
        if (user.getRole() == Role.STUDENT && !"TIMETABLE".equals(key)) {
            return entryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(key, user.getUsername());
        }
        return entryRepository.findByModuleKeyOrderByCreatedAtDesc(key);
    }

    @PostMapping("/entries/{moduleKey}")
    @PreAuthorize("isAuthenticated()")
    public KlerpModuleEntry createEntry(
            @PathVariable String moduleKey,
            @RequestBody CreateEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getCurrentUser(userDetails);
        String key = moduleKey.toUpperCase();
        LocalDateTime now = LocalDateTime.now();
        KlerpModuleEntry saved = entryRepository.save(KlerpModuleEntry.builder()
                .moduleKey(key)
                .ownerUsername(user.getUsername())
                .title(request.title())
                .details(request.details())
                .metaValue(request.metaValue())
                .status("SUBMITTED")
                .handlerRole(MODULE_HANDLER_ROLES.getOrDefault(key, "ADMIN"))
                .createdAt(now)
                .updatedAt(now)
                .build());
        auditService.record(user.getUsername(), user.getRole().name(), ErpModule.STUDENT_SERVICES,
                "KlerpModuleEntry", String.valueOf(saved.getId()), "SUBMIT_" + key, "INFO",
                request.title(), null, "SUBMITTED");
        return saved;
    }

    @PostMapping("/entries/{id}/handle")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    public KlerpModuleEntry handleEntry(
            @PathVariable Long id,
            @RequestBody HandleEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        KlerpModuleEntry entry = entryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entry not found."));
        entry.setStatus(request.status() == null ? "APPROVED" : request.status().toUpperCase());
        entry.setHandledBy(actor.getUsername());
        entry.setHandlerNotes(request.handlerNotes());
        entry.setUpdatedAt(LocalDateTime.now());
        KlerpModuleEntry saved = entryRepository.save(entry);
        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.STUDENT_SERVICES,
                "KlerpModuleEntry", String.valueOf(id), "HANDLE_" + entry.getModuleKey(), "INFO",
                request.handlerNotes(), null, saved.getStatus());
        return saved;
    }

    @GetMapping("/nodue")
    @PreAuthorize("isAuthenticated()")
    public List<NoDueClearance> listNoDues(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        if (user.getRole() == Role.STUDENT) {
            return noDueRepository.findByStudentUsername(user.getUsername()).map(List::of).orElse(List.of());
        }
        return noDueRepository.findAll();
    }

    @PostMapping("/nodue/request")
    @PreAuthorize("hasRole('STUDENT')")
    public NoDueClearance requestNoDue(@AuthenticationPrincipal UserDetails userDetails) {
        return noDueRepository.findByStudentUsername(userDetails.getUsername())
                .orElseGet(() -> noDueRepository.save(NoDueClearance.builder()
                        .studentUsername(userDetails.getUsername())
                        .status("PENDING")
                        .updatedAt(LocalDateTime.now())
                        .build()));
    }

    @PostMapping("/nodue/{id}/clear")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    public NoDueClearance clearNoDueDepartment(
            @PathVariable Long id,
            @RequestParam String department,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        String dept = department.toUpperCase();
        boolean authorized = actor.getRole() == Role.ADMIN
                || (actor.getRole() == Role.WARDEN && ("HOSTEL".equals(dept) || "TRANSPORT".equals(dept)))
                || (actor.getRole() == Role.FACULTY && ("DEPARTMENT".equals(dept) || "LIBRARY".equals(dept)));
        if (!authorized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Role " + actor.getRole() + " is not authorized to clear " + dept + " No-Due.");
        }

        NoDueClearance nd = noDueRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No-Due record not found."));
        switch (dept) {
            case "LIBRARY" -> nd.setLibraryCleared(true);
            case "HOSTEL" -> nd.setHostelCleared(true);
            case "ACCOUNTS" -> nd.setAccountsCleared(true);
            case "TRANSPORT" -> nd.setTransportCleared(true);
            case "STORE" -> nd.setStoreCleared(true);
            case "DEPARTMENT" -> nd.setDepartmentCleared(true);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown department: " + department);
        }
        boolean all = nd.isLibraryCleared() && nd.isHostelCleared() && nd.isAccountsCleared()
                && nd.isTransportCleared() && nd.isStoreCleared() && nd.isDepartmentCleared();
        nd.setStatus(all ? "CLEARED" : "PARTIAL");
        nd.setUpdatedAt(LocalDateTime.now());
        NoDueClearance saved = noDueRepository.save(nd);

        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.STUDENT_SERVICES,
                "NoDueClearance", String.valueOf(id), "CLEAR_" + dept, "INFO",
                "Cleared " + dept + " for " + nd.getStudentUsername(), null, saved.getStatus());

        if (all) {
            eventBusService.publish(DomainEventType.MODULE_DATA_FINALISED, ErpModule.STUDENT_SERVICES,
                    "ADMIN", "NODUE-" + id,
                    "{\"event\":\"NODUE_COMPLETED\",\"student\":\"" + nd.getStudentUsername() + "\"}");
        }
        return saved;
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record CreateEntryRequest(String title, String details, String metaValue) {}
    public record HandleEntryRequest(String status, String handlerNotes) {}
}
