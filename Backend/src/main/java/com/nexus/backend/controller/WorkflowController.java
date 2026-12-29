package com.nexus.backend.controller;

import com.nexus.backend.academic.CondonationRequestRepository;
import com.nexus.backend.academic.CourseRegistration;
import com.nexus.backend.academic.CourseRegistrationRepository;
import com.nexus.backend.admissions.AdmissionApplicationRepository;
import com.nexus.backend.events.DomainEventOutbox;
import com.nexus.backend.events.DomainEventOutboxRepository;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.finance.FeeLedgerRepository;
import com.nexus.backend.klerp.NoDueClearance;
import com.nexus.backend.klerp.NoDueClearanceRepository;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.MarkRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.services.HostelGatePassRepository;
import com.nexus.backend.services.LibraryBookRepository;
import com.nexus.backend.workflow.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/workflows")
@CrossOrigin(origins = "*")
public class WorkflowController {

    private final WorkflowDefinitionRegistry registry;
    private final WorkflowService workflowService;
    private final WorkflowInstanceRepository instanceRepository;
    private final WorkflowHistoryRepository historyRepository;
    private final DomainEventOutboxRepository outboxRepository;
    private final EventBusService eventBusService;
    private final UserRepository userRepository;

    @Autowired(required = false)
    private StudentRepository studentRepository;
    @Autowired(required = false)
    private CourseRegistrationRepository courseRegistrationRepository;
    @Autowired(required = false)
    private MarkRepository markRepository;
    @Autowired(required = false)
    private FeeLedgerRepository feeLedgerRepository;
    @Autowired(required = false)
    private NoDueClearanceRepository noDueClearanceRepository;
    @Autowired(required = false)
    private LibraryBookRepository libraryBookRepository;
    @Autowired(required = false)
    private HostelGatePassRepository gatePassRepository;
    @Autowired(required = false)
    private AdmissionApplicationRepository admissionRepository;
    @Autowired(required = false)
    private CondonationRequestRepository condonationRepository;

    public WorkflowController(
            WorkflowDefinitionRegistry registry,
            WorkflowService workflowService,
            WorkflowInstanceRepository instanceRepository,
            WorkflowHistoryRepository historyRepository,
            DomainEventOutboxRepository outboxRepository,
            EventBusService eventBusService,
            UserRepository userRepository
    ) {
        this.registry = registry;
        this.workflowService = workflowService;
        this.instanceRepository = instanceRepository;
        this.historyRepository = historyRepository;
        this.outboxRepository = outboxRepository;
        this.eventBusService = eventBusService;
        this.userRepository = userRepository;
    }

    @GetMapping("/definitions")
    @PreAuthorize("isAuthenticated()")
    public List<WorkflowDefinitionRegistry.WorkflowDefinition> getDefinitions() {
        return registry.getAll();
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public MyWorkflowsResponse getMyWorkflows(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        List<WorkflowInstance> initiated = instanceRepository.findByInitiatorUsernameOrderByUpdatedAtDesc(user.getUsername());
        List<WorkflowInstance> assigned = instanceRepository.findByCurrentApproverRoleAndStatusInOrderByUpdatedAtDesc(
                user.getRole(),
                List.of(WorkflowStatus.PENDING, WorkflowStatus.IN_PROGRESS, WorkflowStatus.ESCALATED)
        );
        return new MyWorkflowsResponse(initiated, assigned);
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("isAuthenticated()")
    public List<WorkflowHistory> getHistory(@PathVariable Long id) {
        return historyRepository.findByWorkflowInstanceIdOrderByTimestampAsc(id);
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public WorkflowInstance startWorkflow(
            @RequestBody StartWorkflowRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User initiator = getCurrentUser(userDetails);
        return workflowService.startWorkflow(
                request.workflowType(),
                request.entityType(),
                request.entityId(),
                initiator,
                request.payloadJson(),
                request.comment()
        );
    }

    @PostMapping("/{id}/act")
    @PreAuthorize("isAuthenticated()")
    public WorkflowInstance actOnWorkflow(
            @PathVariable Long id,
            @RequestBody WorkflowActionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User actor = getCurrentUser(userDetails);
        return workflowService.actOnWorkflow(id, actor, request.decision(), request.comment());
    }

    @PostMapping("/escalate-overdue")
    @PreAuthorize("hasRole('ADMIN')")
    public EscalationSweepResponse triggerEscalations() {
        int escalatedCount = workflowService.escalateOverdueWorkflows();
        return new EscalationSweepResponse(escalatedCount);
    }

    @GetMapping("/events/outbox")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DomainEventOutbox> getEventOutbox() {
        return outboxRepository.findTop50ByOrderByCreatedAtDesc();
    }

    /**
     * Connected University ERP Lifecycle view linking Admission -> Fees -> Registration -> Attendance -> Results -> Hallticket -> No-Due -> Services.
     */
    @GetMapping("/university-lifecycle")
    @PreAuthorize("isAuthenticated()")
    public UniversityLifecycleResponse getUniversityLifecycle(@AuthenticationPrincipal UserDetails userDetails) {
        User user = getCurrentUser(userDetails);
        List<LifecycleStage> stages = new ArrayList<>();

        if (user.getRole() == Role.STUDENT) {
            Student student = studentRepository == null ? null
                    : studentRepository.findByUser(user).or(() -> studentRepository.findByInstitutionalId(user.getUsername())).orElse(null);

            double feeDue = feeLedgerRepository == null
                    ? (student != null && student.getFeeDue() != null ? student.getFeeDue() : 0.0)
                    : feeLedgerRepository.findByStudentIdOrderByCreatedAtDesc(user.getUsername()).stream()
                    .mapToDouble(l -> Math.max(0.0, (l.getAmount() == null ? 0.0 : l.getAmount()) - (l.getPaidAmount() == null ? 0.0 : l.getPaidAmount())))
                    .sum();

            List<CourseRegistration> regs = courseRegistrationRepository == null
                    ? List.of()
                    : courseRegistrationRepository.findByStudentUsernameOrderByCreatedAtDesc(user.getUsername()).stream()
                    .filter(r -> "SAVED".equalsIgnoreCase(r.getStatus()) || "CONFIRMED".equalsIgnoreCase(r.getStatus()))
                    .toList();

            int attPct = student != null && student.getAttendancePercentage() != null ? student.getAttendancePercentage() : 0;
            int markCount = (student != null && markRepository != null) ? markRepository.findByStudentId(student.getId()).size() : 0;
            double cgpa = student != null && student.getCgpa() != null ? student.getCgpa() : 0.0;

            double libFine = libraryBookRepository == null ? 0.0
                    : libraryBookRepository.findAll().stream()
                    .filter(b -> user.getUsername().equalsIgnoreCase(b.getIssuedToUsername()))
                    .mapToDouble(b -> b.getFineAmount() == null ? 0.0 : b.getFineAmount())
                    .sum();
            int passCount = gatePassRepository == null ? 0
                    : gatePassRepository.findTop5ByStudentUsernameOrderByOutTimeDesc(user.getUsername()).size();

            NoDueClearance noDue = noDueClearanceRepository == null ? null
                    : noDueClearanceRepository.findByStudentUsername(user.getUsername()).orElse(null);
            int clearedNodes = noDue == null ? 0 : countClearedNoDueNodes(noDue);
            boolean hallEligible = !user.isSuspended() && attPct >= 75 && feeDue <= 0.0 && libFine <= 0.0;

            stages.add(new LifecycleStage(1, "Admission & University ID", "W1",
                    student != null ? "VERIFIED" : "PENDING",
                    student != null ? "ID " + student.getInstitutionalId() + " (" + Objects.toString(student.getBranch(), "Core") + ")" : "Profile linking pending",
                    "/portal/profile?tab=personal"));
            stages.add(new LifecycleStage(2, "Fee Clearance & Ledger", "W5/W6",
                    feeDue <= 0 ? "CLEARED" : "ACTION_REQUIRED",
                    feeDue <= 0 ? "All semester dues cleared (INR 0)" : "Outstanding due: INR " + Math.round(feeDue),
                    "/portal/finance/fees?tab=structure"));
            stages.add(new LifecycleStage(3, "Academic Registration", "W2",
                    regs.isEmpty() ? "PENDING" : "COMPLETED",
                    regs.isEmpty() ? "Verify fees with advisor & register semester courses" : regs.size() + " saved registered course(s)",
                    "/portal/klerp/academic_registration"));
            stages.add(new LifecycleStage(4, "Attendance Register", "W3",
                    attPct >= 75 ? "COMPLETED" : "ACTION_REQUIRED",
                    "Overall attendance " + attPct + "% (Minimum 75% required)",
                    "/portal/student/attendance"));
            stages.add(new LifecycleStage(5, "Results & My CGPA", "W4",
                    markCount > 0 ? "COMPLETED" : "IN_PROGRESS",
                    "CGPA " + String.format("%.2f", cgpa) + " across " + markCount + " declared result(s)",
                    "/portal/student/results"));
            stages.add(new LifecycleStage(6, "Exam Hallticket Gate", "COE",
                    hallEligible ? "ELIGIBLE" : "BLOCKED",
                    hallEligible ? "All 4 compliance gates passed" : "Clear attendance / fees / library holds to unlock QR",
                    "/portal/exams"));
            stages.add(new LifecycleStage(7, "Hostel & Library", "W12",
                    libFine <= 0 ? "ACTIVE" : "ACTION_REQUIRED",
                    "Room: " + Objects.toString(user.getHostelBlock(), "Day Scholar") + " · Passes: " + passCount + " · Lib Fine: INR " + Math.round(libFine),
                    "/portal/student/hostel"));
            stages.add(new LifecycleStage(8, "6-Node Nodue & Registrar", "W11",
                    clearedNodes == 6 ? "CLEARED" : "IN_PROGRESS",
                    clearedNodes + "/6 departments cleared · Certificates unlocked after 6/6",
                    "/portal/klerp/nodue"));
        } else {
            long studentCount = studentRepository == null ? 0 : studentRepository.count();
            long regCount = courseRegistrationRepository == null ? 0 : courseRegistrationRepository.count();
            long markCount = markRepository == null ? 0 : markRepository.count();
            long admCount = admissionRepository == null ? 0 : admissionRepository.count();
            long pendingPasses = gatePassRepository == null ? 0 : gatePassRepository.countByStatus("REQUESTED");
            long openDuesCount = feeLedgerRepository == null ? 0
                    : feeLedgerRepository.findAll().stream().filter(f -> !"PAID".equalsIgnoreCase(f.getStatus()) && !"WAIVED".equalsIgnoreCase(f.getStatus())).count();
            long pendingCond = condonationRepository == null ? 0
                    : condonationRepository.findAll().stream().filter(c -> "PENDING".equalsIgnoreCase(c.getStatus())).count();
            long pendingNoDue = noDueClearanceRepository == null ? 0
                    : noDueClearanceRepository.findAll().stream().filter(n -> !"CLEARED".equalsIgnoreCase(n.getStatus())).count();

            stages.add(new LifecycleStage(1, "Admissions Pipeline", "W1", "ACTIVE", admCount + " admission applications recorded", "/portal/admissions"));
            stages.add(new LifecycleStage(2, "Fee Verification & Ledger", "W5/W6", openDuesCount > 0 ? "ACTION_REQUIRED" : "CLEARED", openDuesCount + " open ledger demand(s)", "/portal/finance/fees"));
            stages.add(new LifecycleStage(3, "Course Registrations", "W2", "ACTIVE", regCount + " semester course registrations across " + studentCount + " students", "/portal/student-records?section=fee-verification"));
            stages.add(new LifecycleStage(4, "Attendance & Condonations", "W3", pendingCond > 0 ? "ACTION_REQUIRED" : "COMPLETED", pendingCond + " pending condonation review(s)", "/portal/faculty/attendance"));
            stages.add(new LifecycleStage(5, "Marks & Publishing", "W4", "ACTIVE", markCount + " student mark entries processed", "/portal/faculty/marks"));
            stages.add(new LifecycleStage(6, "Hostel Out-Pass Queue", "W12", pendingPasses > 0 ? "ACTION_REQUIRED" : "COMPLETED", pendingPasses + " requested gate pass(es)", "/portal/services/hostel"));
            stages.add(new LifecycleStage(7, "6-Node Nodue Sign-off", "W11", pendingNoDue > 0 ? "IN_PROGRESS" : "COMPLETED", pendingNoDue + " pending No-Due clearance(s)", "/portal/klerp/nodue"));
        }

        List<WorkflowInstance> assigned = instanceRepository.findByCurrentApproverRoleAndStatusInOrderByUpdatedAtDesc(
                user.getRole(),
                List.of(WorkflowStatus.PENDING, WorkflowStatus.IN_PROGRESS, WorkflowStatus.ESCALATED)
        );
        return new UniversityLifecycleResponse(user.getRole().name(), stages, assigned.size());
    }

    private int countClearedNoDueNodes(NoDueClearance nd) {
        int c = 0;
        if (nd.isDepartmentCleared()) c++;
        if (nd.isLibraryCleared()) c++;
        if (nd.isHostelCleared()) c++;
        if (nd.isTransportCleared()) c++;
        if (nd.isStoreCleared()) c++;
        if (nd.isAccountsCleared()) c++;
        return c;
    }

    @PostMapping("/events/{id}/retry")
    @PreAuthorize("hasRole('ADMIN')")
    public DomainEventOutbox retryEvent(@PathVariable Long id) {
        return eventBusService.retryDeadLetter(id);
    }

    private User getCurrentUser(UserDetails userDetails) {
        return userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public record StartWorkflowRequest(
            WorkflowType workflowType,
            String entityType,
            String entityId,
            String payloadJson,
            String comment
    ) {}

    public record WorkflowActionRequest(String decision, String comment) {}
    public record MyWorkflowsResponse(List<WorkflowInstance> initiated, List<WorkflowInstance> assignedToMyRole) {}
    public record EscalationSweepResponse(int escalatedCount) {}
    public record LifecycleStage(int step, String title, String workflowCode, String status, String summary, String targetPath) {}
    public record UniversityLifecycleResponse(String role, List<LifecycleStage> stages, int assignedActionCount) {}
}
