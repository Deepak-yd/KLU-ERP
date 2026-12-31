package com.nexus.backend.services;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedger;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.klerp.NoDueClearance;
import com.nexus.backend.klerp.NoDueClearanceRepository;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.RequirePermission;
import com.nexus.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "*")
public class CampusServicesController {

    private final LibraryBookRepository bookRepository;
    private final HostelGatePassRepository gatePassRepository;
    private final ProcurementIndentRepository indentRepository;
    private final MaintenanceTicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final PermissionMatrixService permissionService;
    private final EventBusService eventBusService;

    @Autowired
    private com.nexus.backend.rbac.AuditService auditService;

    @Autowired(required = false)
    private NoDueClearanceRepository noDueRepository;

    @Autowired(required = false)
    private FeeLedgerRepository feeLedgerRepository;

    public CampusServicesController(
            LibraryBookRepository bookRepository,
            HostelGatePassRepository gatePassRepository,
            ProcurementIndentRepository indentRepository,
            MaintenanceTicketRepository ticketRepository,
            UserRepository userRepository,
            PermissionMatrixService permissionService,
            EventBusService eventBusService
    ) {
        this.bookRepository = bookRepository;
        this.gatePassRepository = gatePassRepository;
        this.indentRepository = indentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.permissionService = permissionService;
        this.eventBusService = eventBusService;
    }

    @GetMapping("/library/books")
    @PreAuthorize("isAuthenticated()")
    public List<LibraryBook> listBooks() {
        return bookRepository.findAll();
    }

    @GetMapping("/library/my-circulation")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LIBRARY, action = PermissionAction.VIEW)
    public LibraryCirculationSummary myLibraryCirculation(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        List<LibraryBook> borrowedBooks = bookRepository.findAll().stream()
                .filter(b -> actor.getRole() != Role.STUDENT
                        || (b.getIssuedToUsername() != null && b.getIssuedToUsername().equalsIgnoreCase(actor.getUsername())))
                .toList();
        double bookFines = borrowedBooks.stream()
                .mapToDouble(b -> b.getFineAmount() == null ? 0.0 : b.getFineAmount())
                .sum();
        List<FeeLedger> libraryDues = feeLedgerRepository == null
                ? List.of()
                : feeLedgerRepository.findByStudentIdOrderByCreatedAtDesc(actor.getUsername()).stream()
                .filter(l -> l.getFeeHead() != null && l.getFeeHead().toUpperCase().contains("LIBRARY"))
                .toList();
        double unpaidLibraryLedger = libraryDues.stream()
                .mapToDouble(l -> Math.max(0.0, (l.getAmount() == null ? 0.0 : l.getAmount()) - (l.getPaidAmount() == null ? 0.0 : l.getPaidAmount())))
                .sum();
        NoDueClearance noDue = noDueRepository == null ? null : noDueRepository.findByStudentUsername(actor.getUsername()).orElse(null);
        return new LibraryCirculationSummary(
                actor.getUsername(),
                borrowedBooks,
                bookFines + unpaidLibraryLedger,
                noDue != null && noDue.isLibraryCleared(),
                libraryDues
        );
    }

    @PostMapping("/library/books")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.LIBRARY, action = PermissionAction.CREATE)
    public LibraryBook addBook(@RequestBody LibraryBook book) {
        return bookRepository.save(book);
    }

    @GetMapping("/hostel/residents")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.VIEW)
    public List<HostelResidentView> listHostelResidents(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (actor.getRole() == Role.STUDENT) {
            return List.of(HostelResidentView.from(actor));
        }
        requireHostelManager(actor);
        return userRepository.findByRole(Role.STUDENT).stream()
                .filter(student -> HostelScope.managesResident(actor, student))
                .map(HostelResidentView::from)
                .toList();
    }

    @PutMapping("/hostel/residents/{id}/room")
    @PreAuthorize("hasAnyRole('ADMIN','WARDEN')")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.EDIT)
    @Transactional
    public HostelResidentView updateRoom(@PathVariable Long id, @RequestBody RoomUpdate request, @AuthenticationPrincipal UserDetails principal) {
        User actor = userRepository.findByUsername(principal.getUsername()).orElseThrow();
        User student = userRepository.lockById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resident not found."));
        if (!HostelScope.managesResident(actor, student)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Resident is outside your assigned hostel.");
        if (!student.isActive()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Inactive student cannot be allotted a room.");
        if (!HostelScope.assigned(request.roomNumber()) || request.roomNumber().trim().length() > 40 || request.reason() == null || request.reason().isBlank() || request.reason().length() > 500)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room number and reason are required.");
        if (!java.util.Objects.equals(student.getRoomNumber(), request.previousRoom())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Room changed; refresh the resident list.");
        String oldRoom = student.getRoomNumber();
        student.setRoomNumber(request.roomNumber().trim());
        userRepository.save(student);
        auditService.record(actor.getUsername(), actor.getRole().name(), ErpModule.HOSTEL, "User", String.valueOf(id), "ROOM_ALLOCATION", "INFO", request.reason(), oldRoom, student.getRoomNumber());
        return HostelResidentView.from(student);
    }

    private static void requireHostelManager(User actor) {
        if (actor.getRole() != Role.ADMIN && actor.getRole() != Role.WARDEN) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hostel management is restricted.");
    }

    private boolean canManagePass(User actor, HostelGatePass pass) {
        return HostelScope.managesPass(actor,pass,userRepository);
    }

    @GetMapping("/hostel/my-room-info")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.VIEW)
    public HostelRoomDetailView myHostelRoomInfo(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        String block = actor.getHostelBlock() == null || actor.getHostelBlock().isBlank() ? "Not Allotted" : actor.getHostelBlock();
        String room = actor.getRoomNumber() == null || actor.getRoomNumber().isBlank() ? "Unassigned" : actor.getRoomNumber();
        boolean allotted = !"Not Allotted".equals(block) && !"Unassigned".equals(room);
        int baseSeed = Math.abs((actor.getUsername() + ":" + room).hashCode());
        double currentUnitsKwh = allotted ? Math.round((42.0 + (baseSeed % 75)) * 10.0) / 10.0 : 0.0;
        List<HostelGatePass> gatePasses = gatePassRepository.findTop5ByStudentUsernameOrderByOutTimeDesc(actor.getUsername());
        return new HostelRoomDetailView(
                actor.getUsername(),
                actor.getName(),
                block,
                room,
                allotted ? "ALLOCATED" : "NOT_ALLOTTED",
                allotted ? ("RFID-PWR-" + room.replaceAll("[^A-Za-z0-9]", "")) : "NONE",
                currentUnitsKwh,
                150.0,
                LocalDateTime.now().toString(),
                gatePasses
        );
    }

    @GetMapping("/hostel/gate-passes")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.VIEW)
    public List<HostelGatePass> listGatePasses(@AuthenticationPrincipal UserDetails userDetails) {
        var user = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (user.getRole() == Role.STUDENT) {
            return gatePassRepository.findByStudentUsernameOrderByOutTimeDesc(user.getUsername());
        }
        requireHostelManager(user);
        return gatePassRepository.findAll().stream().filter(pass -> canManagePass(user, pass)).toList();
    }

    @PostMapping("/hostel/gate-passes")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.CREATE)
    public HostelGatePass requestGatePass(@RequestBody GatePassRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        User student = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (student.getRole() != Role.STUDENT) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a student can request their own gate pass.");
        if (request.hostelBlock() == null || request.hostelBlock().isBlank() || request.roomNo() == null || request.roomNo().isBlank() || request.reason() == null || request.reason().isBlank() || request.reason().length() > 500) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hostel, room and reason are required.");
        if (!HostelScope.assigned(student.getHostelBlock()) || !HostelScope.assigned(student.getRoomNumber())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Hostel room must be allotted before requesting an out-pass.");
        if (!HostelScope.matches(student.getHostelBlock(), request.hostelBlock()) || !HostelScope.matches(student.getRoomNumber(), request.roomNo())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use your currently allocated hostel and room.");
        if (request.outTime() == null || request.expectedReturn() == null || !request.expectedReturn().isAfter(request.outTime()) || request.outTime().isBefore(LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a future departure and later return time.");
        return gatePassRepository.save(HostelGatePass.builder()
                .studentUsername(userDetails.getUsername())
                .hostelBlock(student.getHostelBlock())
                .roomNo(student.getRoomNumber())
                .reason(request.reason())
                .outTime(request.outTime() == null ? LocalDateTime.now().plusHours(1) : request.outTime())
                .expectedReturn(request.expectedReturn() == null ? LocalDateTime.now().plusDays(1) : request.expectedReturn())
                .status("REQUESTED")
                .build());
    }

    @PostMapping("/hostel/gate-passes/{id}/approve")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.APPROVE)
    @Transactional
    public HostelGatePass approveGatePass(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        var actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        HostelGatePass pass = gatePassRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gate pass not found."));
        requireHostelManager(actor);
        if (!canManagePass(actor,pass)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Gate pass is outside your assigned hostel.");
        requireStatus(pass.getStatus(), "REQUESTED", "Gate pass has already been reviewed.");
        pass.setStatus("WARDEN_APPROVED");
        pass.setWardenApprovedBy(actor.getUsername());
        pass.setQrCode("GP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        eventBusService.publish(DomainEventType.HOSTEL_GATE_PASS_APPROVED, ErpModule.HOSTEL,
                "STUDENT,WARDEN", pass.getQrCode(), "{\"student\":\"" + pass.getStudentUsername() + "\"}");
        return gatePassRepository.save(pass);
    }

    @PostMapping("/hostel/gate-passes/{id}/reject")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.APPROVE)
    @Transactional
    public HostelGatePass rejectGatePass(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        var actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        HostelGatePass pass = gatePassRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gate pass not found."));
        requireHostelManager(actor);
        if (!canManagePass(actor,pass)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Gate pass is outside your assigned hostel.");
        requireStatus(pass.getStatus(), "REQUESTED", "Gate pass has already been reviewed.");
        pass.setStatus("REJECTED");
        pass.setQrCode(null);
        pass.setWardenApprovedBy(actor.getUsername());
        return gatePassRepository.save(pass);
    }

    @DeleteMapping("/hostel/gate-passes/{id}")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.HOSTEL, action = PermissionAction.DELETE)
    @Transactional
    public void deleteGatePass(@PathVariable Long id, @AuthenticationPrincipal UserDetails principal) {
        User actor = userRepository.findByUsername(principal.getUsername()).orElseThrow();
        requireHostelManager(actor);
        HostelGatePass pass = gatePassRepository.lockById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gate pass not found."));
        if (!canManagePass(actor,pass)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Gate pass is outside your assigned hostel.");
        requireStatus(pass.getStatus(), "REQUESTED", "Reviewed gate passes must be retained for audit.");
        gatePassRepository.delete(pass);
    }

    @GetMapping("/procurement/indents")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    public List<ProcurementIndent> listIndents(@AuthenticationPrincipal UserDetails principal) {
        User actor = userRepository.findByUsername(principal.getUsername()).orElseThrow();
        return actor.getRole() == Role.ADMIN ? indentRepository.findAll() : indentRepository.findByRequestedBy(actor.getUsername());
    }

    @PostMapping("/procurement/indents")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'WARDEN')")
    public ProcurementIndent createIndent(@RequestBody IndentRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        if (request.itemName() == null || request.itemName().isBlank() || request.itemName().length() > 255 || request.quantity() <= 0 || request.estimatedCost() == null || !Double.isFinite(request.estimatedCost()) || request.estimatedCost() <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item, positive quantity and positive cost are required.");
        return indentRepository.save(ProcurementIndent.builder()
                .requestedBy(userDetails.getUsername())
                .itemName(request.itemName())
                .quantity(request.quantity())
                .estimatedCost(request.estimatedCost())
                .status("INDENTED")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/procurement/indents/{id}/issue-po")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ProcurementIndent issuePo(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        ProcurementIndent indent = indentRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Indent not found."));
        requireStatus(indent.getStatus(), "INDENTED", "Only an open indent may receive a PO.");
        if (indent.getRequestedBy().equalsIgnoreCase(userDetails.getUsername())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The requester cannot issue their own purchase order.");
        indent.setStatus("PO_ISSUED");
        indent.setPoIssuedBy(userDetails.getUsername());
        return indentRepository.save(indent);
    }

    @PostMapping("/procurement/indents/{id}/grn")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ProcurementIndent acceptGrn(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        ProcurementIndent indent = indentRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Indent not found."));
        requireStatus(indent.getStatus(), "PO_ISSUED", "A purchase order must be issued before goods receipt.");
        indent.setStatus("GRN_ACCEPTED");
        indent.setGrnReceivedBy(userDetails.getUsername());
        return indentRepository.save(indent);
    }

    @GetMapping("/maintenance/tickets")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.INFRASTRUCTURE, action = PermissionAction.VIEW)
    public List<MaintenanceTicket> listTickets(@AuthenticationPrincipal UserDetails principal) {
        User actor = userRepository.findByUsername(principal.getUsername()).orElseThrow();
        if (actor.getRole() == Role.WARDEN) return ticketRepository.findAll().stream().filter(ticket -> managesHostelTicket(actor,ticket)).toList();
        return permissionService.hasPermission(actor, ErpModule.INFRASTRUCTURE, PermissionAction.APPROVE) || permissionService.hasPermission(actor, ErpModule.INFRASTRUCTURE, PermissionAction.EDIT) ? ticketRepository.findAll() : ticketRepository.findByRaisedBy(actor.getUsername());
    }

    @PostMapping("/maintenance/tickets")
    @PreAuthorize("isAuthenticated()")
    @RequirePermission(module = ErpModule.INFRASTRUCTURE, action = PermissionAction.CREATE)
    public MaintenanceTicket raiseTicket(@RequestBody TicketRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        if (request.location() == null || request.location().isBlank() || request.location().length() > 255 || request.issue() == null || request.issue().isBlank() || request.issue().length() > 500 || (request.priority() != null && !List.of("LOW", "MEDIUM", "HIGH").contains(request.priority()))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Location, issue and a valid priority are required.");
        User actor=userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        String location=request.location();
        if (actor.getRole()==Role.STUDENT && HostelScope.matches(location,"Hostel Block")) {
            if (!HostelScope.assigned(actor.getHostelBlock())) throw new ResponseStatusException(HttpStatus.CONFLICT,"You have no assigned hostel block.");
            location=actor.getHostelBlock();
        }
        return ticketRepository.save(MaintenanceTicket.builder()
                .raisedBy(userDetails.getUsername())
                .location(location)
                .issue(request.issue())
                .priority(request.priority() == null ? "MEDIUM" : request.priority())
                .status("OPEN")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/maintenance/tickets/{id}/resolve")
    @PreAuthorize("isAuthenticated()")
    @Transactional
    public MaintenanceTicket resolveTicket(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (!permissionService.hasPermission(actor, ErpModule.INFRASTRUCTURE, PermissionAction.APPROVE)
                && !permissionService.hasPermission(actor, ErpModule.INFRASTRUCTURE, PermissionAction.EDIT)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to resolve tickets.");
        }
        MaintenanceTicket ticket = ticketRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found."));
        if (actor.getRole() == Role.WARDEN && !managesHostelTicket(actor,ticket)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Ticket is outside your assigned hostel.");
        if (!List.of("OPEN", "ASSIGNED").contains(ticket.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Ticket is already resolved or closed.");
        ticket.setStatus("RESOLVED");
        ticket.setAssignedTo(userDetails.getUsername());
        return ticketRepository.save(ticket);
    }

    private boolean managesHostelTicket(User actor, MaintenanceTicket ticket) {
        return HostelScope.managesTicket(actor,ticket,userRepository);
    }
    public record RoomUpdate(String roomNumber, String previousRoom, String reason) {}
    private static void requireStatus(String actual, String expected, String message) {
        if (!expected.equals(actual)) throw new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    public record GatePassRequest(String hostelBlock, String roomNo, String reason, LocalDateTime outTime, LocalDateTime expectedReturn) {}
    public record IndentRequest(String itemName, int quantity, Double estimatedCost) {}
    public record TicketRequest(String location, String issue, String priority) {}
    public record HostelResidentView(Long id, String username, String name, String department, String hostelBlock, String roomNumber, String phone, String email) {
        static HostelResidentView from(User u) {
            return new HostelResidentView(u.getId(), u.getUsername(), u.getName(), u.getDepartment(), u.getHostelBlock(), u.getRoomNumber(), u.getPhone(), u.getEmail());
        }
    }
    public record HostelRoomDetailView(
            String studentUsername,
            String studentName,
            String hostelBlock,
            String roomNumber,
            String allocationStatus,
            String rfidMeterId,
            double currentUnitsKwh,
            double monthlyFreeUnitsKwh,
            String meterSyncedAt,
            List<HostelGatePass> recentGatePasses
    ) {}
    public record LibraryCirculationSummary(
            String username,
            List<LibraryBook> borrowedBooks,
            double totalFineDue,
            boolean libraryNoDueCleared,
            List<FeeLedger> libraryFeeDues
    ) {}
}
