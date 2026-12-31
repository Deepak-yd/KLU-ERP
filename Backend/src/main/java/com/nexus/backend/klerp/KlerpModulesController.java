package com.nexus.backend.klerp;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.service.ErpNotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/klerp")
@CrossOrigin(origins = "*")
public class KlerpModulesController {

    private static final Map<String, String> MODULE_HANDLER_ROLES = Map.ofEntries(
            Map.entry("ACADEMIC_REGISTRATION", "ADMIN / FACULTY"),
            Map.entry("CAREER_CHOICE", "ADMIN / FACULTY"),
            Map.entry("CRT", "ADMIN / FACULTY"),
            Map.entry("COUNSELLING_DIARY", "FACULTY"),
            Map.entry("CLUBS", "ADMIN / FACULTY"),
            Map.entry("EXAM_SECTION", "ADMIN / FACULTY"),
            Map.entry("FEEDBACK", "ADMIN / FACULTY"),
            Map.entry("INFRA_SOFTWARE", "ADMIN"),
            Map.entry("INFRA_FEEDBACK", "ADMIN / WARDEN"),
            Map.entry("HOSTEL_ENROLLMENT", "ADMIN / WARDEN"),
            Map.entry("HOSTEL_ROOM_REG", "ADMIN / WARDEN"),
            Map.entry("HOSTEL_POWER_METER", "ADMIN / WARDEN"),
            Map.entry("NODUE", "ADMIN / FACULTY / WARDEN"),
            Map.entry("PSYCHOMETRIC", "ADMIN / FACULTY"),
            Map.entry("QUIZ", "ADMIN / FACULTY"),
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

    @Autowired
    private com.nexus.backend.rbac.PermissionMatrixService permissionMatrixService;
    private static final java.util.Set<String> HOSTEL_MODULES=java.util.Set.of("HOSTEL_ENROLLMENT","HOSTEL_ROOM_REG","HOSTEL_POWER_METER");
    private static final java.util.Set<String> ACTIVITY_MODULES=java.util.Set.of("CLUBS","CRT","CAREER_CHOICE");

    @Autowired(required = false)
    private ErpNotificationService notificationService;

    @Autowired(required = false)
    private com.nexus.backend.workflow.WorkflowService workflowService;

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

    @GetMapping("/catalog")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> getFullPortalCatalog() {
        return Map.of(
                "portalName", "KL ERP",
                "studentMenu", KlerpPortalCatalog.STUDENT_MENU_SECTIONS,
                "feeHeads", KlerpPortalCatalog.FEE_PAYMENT_HEADS,
                "psychometricTests", KlerpPortalCatalog.PSYCHOMETRIC_TESTS,
                "infraSoftware", KlerpPortalCatalog.INFRA_SOFTWARE_LIST,
                "themes", KlerpPortalCatalog.THEME_PALETTES,
                "handlerRoles", MODULE_HANDLER_ROLES
        );
    }

    @GetMapping("/catalog/{moduleKey}")
    @PreAuthorize("isAuthenticated()")
    public Map<String, Object> getModuleCatalog(@PathVariable String moduleKey) {
        String key = moduleKey.trim().toUpperCase();
        var matchingSection = KlerpPortalCatalog.STUDENT_MENU_SECTIONS.stream()
                .filter(s -> s.key().equalsIgnoreCase(key))
                .findFirst()
                .orElse(null);

        Object specializedData = switch (key) {
            case "PSYCHOMETRIC" -> KlerpPortalCatalog.PSYCHOMETRIC_TESTS;
            case "FEE_PAYMENTS", "FEES" -> KlerpPortalCatalog.FEE_PAYMENT_HEADS;
            case "INFRASTRUCTURE", "INFRA_SOFTWARE" -> KlerpPortalCatalog.INFRA_SOFTWARE_LIST;
            case "THEMES" -> KlerpPortalCatalog.THEME_PALETTES;
            default -> List.of();
        };

        return Map.of(
                "moduleKey", key,
                "handlerRole", MODULE_HANDLER_ROLES.getOrDefault(key, "ADMIN"),
                "menuSection", matchingSection == null ? Map.of() : matchingSection,
                "items", specializedData
        );
    }

    @GetMapping("/psychometric/tests")
    @PreAuthorize("isAuthenticated()")
    public List<KlerpPortalCatalog.PsychometricTestSpec> listPsychometricTests() {
        return KlerpPortalCatalog.PSYCHOMETRIC_TESTS;
    }

    @GetMapping("/themes")
    @PreAuthorize("isAuthenticated()")
    public List<KlerpPortalCatalog.ThemePaletteSpec> listThemes() {
        return KlerpPortalCatalog.THEME_PALETTES;
    }

    /**
     * KL ERP compatible searchable menu feed matching /js/menu-student.json autocomplete index.
     */
    @GetMapping("/menu-search")
    @PreAuthorize("isAuthenticated()")
    public List<MenuSearchItem> searchMenu(@RequestParam(required = false) String q) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        List<MenuSearchItem> items = new ArrayList<>();
        for (KlerpPortalCatalog.KlerpMenuSection section : KlerpPortalCatalog.STUDENT_MENU_SECTIONS) {
            if (section.subItems() == null || section.subItems().isEmpty()) {
                items.add(new MenuSearchItem(
                        section.key(),
                        section.label(),
                        section.label(),
                        section.moduleCode(),
                        "/portal/klerp/" + section.key().toLowerCase(Locale.ROOT),
                        section.legacyRoute(),
                        "SECTION"
                ));
            } else {
                for (KlerpPortalCatalog.KlerpMenuSubItem sub : section.subItems()) {
                    items.add(new MenuSearchItem(
                            section.key(),
                            section.label(),
                            sub.label(),
                            section.moduleCode(),
                            sub.nexusPath(),
                            sub.legacyRoute(),
                            "MENU_ITEM"
                    ));
                }
            }
        }
        if (needle.isEmpty()) {
            return items;
        }
        return items.stream()
                .filter(i -> i.label().toLowerCase(Locale.ROOT).contains(needle)
                        || i.sectionLabel().toLowerCase(Locale.ROOT).contains(needle)
                        || i.moduleCode().toLowerCase(Locale.ROOT).contains(needle)
                        || i.legacyRoute().toLowerCase(Locale.ROOT).contains(needle))
                .toList();
    }

    public record MenuSearchItem(
            String sectionKey,
            String sectionLabel,
            String label,
            String moduleCode,
            String nexusPath,
            String legacyRoute,
            String type
    ) {}

    @GetMapping("/entries/{moduleKey}")
    @PreAuthorize("isAuthenticated()")
    public List<KlerpModuleEntry> listEntries(
            @PathVariable String moduleKey,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getCurrentUser(userDetails);
        String key = moduleKey.toUpperCase();
        if (HOSTEL_MODULES.contains(key)) {
            requireHostelPermission(user, com.nexus.backend.model.PermissionAction.VIEW);
            if (user.getRole()==Role.STUDENT) return entryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(key,user.getUsername());
            return entryRepository.findByModuleKeyOrderByCreatedAtDesc(key).stream().filter(entry -> managesHostelEntry(user, entry)).toList();
        }
        if ("INFRA_FEEDBACK".equals(key) && (!List.of(Role.STUDENT, Role.ADMIN, Role.WARDEN).contains(user.getRole()) || !permissionMatrixService.hasPermission(user,ErpModule.INFRASTRUCTURE,com.nexus.backend.model.PermissionAction.VIEW))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Infrastructure feedback is restricted.");
        }
        if (ACTIVITY_MODULES.contains(key) && (!List.of(Role.STUDENT,Role.ADMIN,Role.FACULTY).contains(user.getRole()) || !permissionMatrixService.hasPermission(user,ErpModule.STUDENT_SERVICES,com.nexus.backend.model.PermissionAction.VIEW))) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Activity records are restricted.");
        if (ACTIVITY_MODULES.contains(key) && user.getRole()==Role.FACULTY) return entryRepository.findByModuleKeyOrderByCreatedAtDesc(key).stream().filter(row->sameDepartment(user,row.getOwnerUsername())).toList();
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
        if (HOSTEL_MODULES.contains(key)) {
            requireHostelPermission(user, com.nexus.backend.model.PermissionAction.CREATE);
            if (user.getRole()!=Role.STUDENT || "HOSTEL_POWER_METER".equals(key)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only student hostel enrollment and room requests are supported.");
            if (request.title()==null || request.title().isBlank() || request.title().length()>250 || request.metaValue()==null || request.metaValue().isBlank() || request.metaValue().length()>250 || request.details()==null || request.details().length()>2000)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Valid hostel request details are required.");
            if ("HOSTEL_ENROLLMENT".equals(key) && enrollmentBlock(request.metaValue())==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select your preferred hostel block.");
            if ("HOSTEL_ROOM_REG".equals(key) && roomParts(request.title())==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select a valid block and room.");
            if (entryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(key,user.getUsername()).stream().anyMatch(e->"SUBMITTED".equals(e.getStatus())||"IN_REVIEW".equals(e.getStatus()))) throw new ResponseStatusException(HttpStatus.CONFLICT,"A pending request already exists.");
        }
        if (ACTIVITY_MODULES.contains(key)) {
            if (user.getRole()!=Role.STUDENT || !permissionMatrixService.hasPermission(user,ErpModule.STUDENT_SERVICES,com.nexus.backend.model.PermissionAction.CREATE)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only authorized students can submit activity records.");
            if(request.title()==null || request.title().isBlank() || request.title().length()>250 || request.metaValue()==null || request.metaValue().isBlank() || request.metaValue().length()>250 || request.details()==null || request.details().length()>2000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid activity record.");
            if("CLUBS".equals(key)){
                String meta=request.metaValue();
                if(meta.startsWith("Register to Club ·")){
                    Integer points=Map.of("KL Coding & AI Society",20,"Robotics & Embedded Makers",20,"NSS & Social Immersive Wing",25,"Literary & Debate Guild",15).get(request.title());
                    if(points==null || !meta.equals("Register to Club · "+points+" SIL pts")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select a valid club from the catalog.");
                }else if(!List.of("Projects/Consultations","Fellowships/Internships","Trainings list","Club Events").contains(meta)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid activity type.");
            }
            if(!"CAREER_CHOICE".equals(key) && entryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc(key,user.getUsername()).stream().anyMatch(row->row.getTitle().equalsIgnoreCase(request.title().trim())&&!"REJECTED".equals(row.getStatus()))) throw new ResponseStatusException(HttpStatus.CONFLICT,"A request for this activity already exists.");
        }
        if ("INFRA_FEEDBACK".equals(key)) {
            if (user.getRole() != Role.STUDENT || !permissionMatrixService.hasPermission(user,ErpModule.INFRASTRUCTURE,com.nexus.backend.model.PermissionAction.CREATE)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students submit infrastructure feedback.");
            if (request.title() == null || request.title().isBlank() || request.title().length() > 150
                    || request.details() == null || request.details().isBlank() || request.details().length() > 1000
                    || request.metaValue() == null || !request.metaValue().matches("Rating: [1-5]/5")) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid facility, rating and feedback are required.");
            }
        }
        String titleUpper = request.title() == null ? "" : request.title().toUpperCase(Locale.ROOT);
        if ("REGISTRAR_OFFICE".equals(key)
                && (titleUpper.contains("TRANSFER CERTIFICATE") || titleUpper.contains("TRANSCRIPT") || titleUpper.contains("MIGRATION"))) {
            boolean cleared = noDueRepository.findByStudentUsername(user.getUsername())
                    .map(nd -> "CLEARED".equalsIgnoreCase(nd.getStatus()))
                    .orElse(false);
            if (!cleared) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Complete 6/6 No-Due Clearance (Nodue) before requesting Transfer Certificate, Official Transcript, or Migration Certificate (W11)."
                );
            }
        }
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
        if (workflowService != null) {
            try {
                com.nexus.backend.workflow.WorkflowType wfType = switch (key) {
                    case "REGISTRAR_OFFICE" -> com.nexus.backend.workflow.WorkflowType.W11_CERTIFICATE_TRANSCRIPT;
                    case "TICKETING", "INFRA_FEEDBACK" -> com.nexus.backend.workflow.WorkflowType.W13_MAINTENANCE_TICKET;
                    case "HOSTEL_ENROLLMENT", "HOSTEL_ROOM_REG" -> com.nexus.backend.workflow.WorkflowType.W12_HOSTEL_GATE_PASS;
                    default -> null;
                };
                if (wfType != null) {
                    workflowService.startWorkflow(wfType, "KlerpModuleEntry", String.valueOf(saved.getId()), user, null, request.title());
                }
            } catch (Exception ignored) {}
        }
        return saved;
    }

    @PostMapping("/entries/{id}/handle")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    @org.springframework.transaction.annotation.Transactional
    public KlerpModuleEntry handleEntry(
            @PathVariable Long id,
            @RequestBody HandleEntryRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        KlerpModuleEntry entry = entryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entry not found."));
        if (HOSTEL_MODULES.contains(entry.getModuleKey())) {
            entry=entryRepository.lockById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Entry not found."));
            requireHostelPermission(actor,com.nexus.backend.model.PermissionAction.APPROVE);
            if (!managesHostelEntry(actor,entry)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Hostel request is outside your assigned block.");
            if (!List.of("SUBMITTED","IN_REVIEW").contains(entry.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Hostel request already reviewed.");
            if (request.status()==null || !List.of("APPROVED","REJECTED").contains(request.status()) || request.handlerNotes()==null || request.handlerNotes().isBlank() || request.handlerNotes().length()>1000)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A decision and notes are required.");
            if ("HOSTEL_ROOM_REG".equals(entry.getModuleKey()) && "APPROVED".equals(request.status())) {
                User found=userRepository.findByUsername(entry.getOwnerUsername()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Student not found."));
                User student=userRepository.lockById(found.getId()).orElseThrow();
                String[] parts=roomParts(entry.getTitle());
                if (parts==null || !managesHostelEntry(actor,entry)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Room request outside your scope.");
                if (!student.isActive() || student.getRole()!=Role.STUDENT) throw new ResponseStatusException(HttpStatus.CONFLICT,"Student is inactive.");
                if (!com.nexus.backend.services.HostelScope.assigned(student.getHostelBlock()) && entryRepository.findByModuleKeyAndOwnerUsernameOrderByCreatedAtDesc("HOSTEL_ENROLLMENT",student.getUsername()).stream().noneMatch(e->"APPROVED".equals(e.getStatus()) && (enrollmentBlock(e.getMetaValue())==null || com.nexus.backend.services.HostelScope.matches(enrollmentBlock(e.getMetaValue()),parts[0]))))
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Hostel enrollment must be approved before allocation.");
                String old=student.getHostelBlock()+" / "+student.getRoomNumber();
                student.setHostelBlock(parts[0]); student.setRoomNumber(parts[1]); userRepository.save(student);
                auditService.record(actor.getUsername(),actor.getRole().name(),ErpModule.HOSTEL,"User",String.valueOf(student.getId()),"ROOM_ALLOCATION","INFO",request.handlerNotes(),old,entry.getTitle());
            }
        }
        if(ACTIVITY_MODULES.contains(entry.getModuleKey())){
            if(!List.of(Role.ADMIN,Role.FACULTY).contains(actor.getRole()) || !permissionMatrixService.hasPermission(actor,ErpModule.STUDENT_SERVICES,com.nexus.backend.model.PermissionAction.EDIT) || actor.getRole()==Role.FACULTY&&!sameDepartment(actor,entry.getOwnerUsername())) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Activity review is restricted.");
            if(!List.of("SUBMITTED","IN_REVIEW").contains(entry.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Activity already reviewed.");
            if(request.status()==null || !List.of("APPROVED","REJECTED").contains(request.status()) || request.handlerNotes()==null || request.handlerNotes().isBlank() || request.handlerNotes().length()>1000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A valid decision and review notes are required.");
        }
        if ("INFRA_FEEDBACK".equals(entry.getModuleKey())) {
            if (!List.of(Role.ADMIN, Role.WARDEN).contains(actor.getRole()) || !permissionMatrixService.hasPermission(actor,ErpModule.INFRASTRUCTURE,com.nexus.backend.model.PermissionAction.EDIT)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Infrastructure feedback review is restricted.");
            if (!"SUBMITTED".equals(entry.getStatus()) && !"IN_REVIEW".equals(entry.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Feedback already handled.");
            if (!"RESOLVED".equals(request.status()) || request.handlerNotes() == null || request.handlerNotes().isBlank()
                    || request.handlerNotes().length() > 1000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resolution notes are required.");
        }
        entry.setStatus(request.status() == null ? "APPROVED" : request.status().toUpperCase());
        entry.setHandledBy(actor.getUsername());
        entry.setHandlerNotes(request.handlerNotes());
        entry.setUpdatedAt(LocalDateTime.now());
        KlerpModuleEntry saved = entryRepository.save(entry);
        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.STUDENT_SERVICES,
                "KlerpModuleEntry", String.valueOf(id), "HANDLE_" + entry.getModuleKey(), "INFO",
                request.handlerNotes(), null, saved.getStatus());
        if (notificationService != null) {
            notificationService.pushByUsername(
                    saved.getOwnerUsername(),
                    "REJECTED".equalsIgnoreCase(saved.getStatus()) ? "WARNING" : "SUCCESS",
                    "KL ERP [" + saved.getModuleKey() + "] '" + saved.getTitle() + "' marked " + saved.getStatus()
                            + " by " + actor.getUsername() + ".",
                    saved.getModuleKey(),
                    "KLERP-" + saved.getId()
            );
        }
        return saved;
    }

    private void requireHostelPermission(User user, com.nexus.backend.model.PermissionAction action) {
        if (!List.of(Role.ADMIN,Role.WARDEN,Role.STUDENT).contains(user.getRole()) || !permissionMatrixService.hasPermission(user,ErpModule.HOSTEL,action))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Hostel access restricted.");
    }
    private static String[] roomParts(String title) {
        if (title==null) return null;
        String[] parts=title.split(" · Room ",-1);
        return parts.length==2 && com.nexus.backend.services.HostelScope.assigned(parts[0]) && com.nexus.backend.services.HostelScope.assigned(parts[1]) && parts[0].trim().length()<=80 && parts[1].trim().length()<=40 ? new String[]{parts[0].trim(),parts[1].trim()} : null;
    }
    private static String enrollmentBlock(String meta) {
        if (meta==null) return null;
        String[] parts=meta.split(" · Block: ",-1);
        return parts.length==2 && com.nexus.backend.services.HostelScope.assigned(parts[1]) && parts[1].trim().length()<=80 ? parts[1].trim() : null;
    }
    private boolean managesHostelEntry(User actor,KlerpModuleEntry entry) {
        if (actor.getRole()==Role.ADMIN) return true;
        if (actor.getRole()!=Role.WARDEN) return false;
        User student=userRepository.findByUsername(entry.getOwnerUsername()).orElse(null);
        if (student==null || student.getRole()!=Role.STUDENT) return false;
        if ("HOSTEL_ROOM_REG".equals(entry.getModuleKey())) {
            String[] target=roomParts(entry.getTitle());
            return target!=null && com.nexus.backend.services.HostelScope.manages(actor,target[0]) &&
                (!com.nexus.backend.services.HostelScope.assigned(student.getHostelBlock()) || com.nexus.backend.services.HostelScope.managesResident(actor,student));
        }
        if ("HOSTEL_ENROLLMENT".equals(entry.getModuleKey())) {
            String target=enrollmentBlock(entry.getMetaValue());
            if (target!=null) return com.nexus.backend.services.HostelScope.manages(actor,target) &&
                (!com.nexus.backend.services.HostelScope.assigned(student.getHostelBlock()) || com.nexus.backend.services.HostelScope.managesResident(actor,student));
        }
        return com.nexus.backend.services.HostelScope.managesResident(actor,student);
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

    private boolean sameDepartment(User actor,String owner){
        return actor.getDepartment()!=null && !actor.getDepartment().isBlank() && userRepository.findByUsername(owner).map(u->actor.getDepartment().equalsIgnoreCase(u.getDepartment())).orElse(false);
    }
    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record CreateEntryRequest(String title, String details, String metaValue) {}
    public record HandleEntryRequest(String status, String handlerNotes) {}
}
