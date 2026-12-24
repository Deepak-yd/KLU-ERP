package com.nexus.backend.hr;

import com.nexus.backend.events.DomainEventType;
import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/hr")
@CrossOrigin(origins = "*")
public class HrController {

    private final LeaveRequestRepository leaveRepository;
    private final PayrollRunRepository payrollRepository;
    private final UserRepository userRepository;
    private final SegregationOfDutyService sodService;
    private final AuditService auditService;
    private final EventBusService eventBusService;

    public HrController(
            LeaveRequestRepository leaveRepository,
            PayrollRunRepository payrollRepository,
            UserRepository userRepository,
            SegregationOfDutyService sodService,
            AuditService auditService,
            EventBusService eventBusService
    ) {
        this.leaveRepository = leaveRepository;
        this.payrollRepository = payrollRepository;
        this.userRepository = userRepository;
        this.sodService = sodService;
        this.auditService = auditService;
        this.eventBusService = eventBusService;
    }

    @PostMapping("/leaves")
    @PreAuthorize("isAuthenticated()")
    public LeaveRequest applyLeave(@RequestBody LeaveApplyRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        return leaveRepository.save(LeaveRequest.builder()
                .employeeUsername(userDetails.getUsername())
                .leaveType(request.leaveType())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .substituteUsername(request.substituteUsername())
                .reason(request.reason())
                .status("PENDING")
                .createdAt(LocalDateTime.now())
                .build());
    }

    @GetMapping("/leaves")
    @PreAuthorize("isAuthenticated()")
    public List<LeaveRequest> listLeaves(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (actor.getRole() == Role.ADMIN) {
            return leaveRepository.findAll();
        }
        return leaveRepository.findByEmployeeUsernameOrderByCreatedAtDesc(actor.getUsername());
    }

    @PostMapping("/leaves/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public LeaveRequest approveLeave(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        LeaveRequest leave = leaveRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Leave request not found."));
        leave.setStatus("APPROVED");
        leave.setApprovedBy(userDetails.getUsername());
        LeaveRequest saved = leaveRepository.save(leave);
        eventBusService.publish(DomainEventType.LEAVE_APPROVED, ErpModule.HR_PAYROLL,
                "TIMETABLE,HR_PAYROLL", "LV-" + id,
                "{\"employee\":\"" + leave.getEmployeeUsername() + "\"}");
        return saved;
    }

    @PostMapping("/payroll/compute")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public PayrollRun computePayroll(@RequestBody PayrollComputeRequest request, @AuthenticationPrincipal UserDetails userDetails) {
        sodService.assertPeriodOpen(ErpModule.HR_PAYROLL, request.periodKey());
        double net = Math.max(0.0, request.grossSalary() - request.deductions());
        return payrollRepository.save(PayrollRun.builder()
                .periodKey(request.periodKey())
                .employeeUsername(request.employeeUsername())
                .grossSalary(request.grossSalary())
                .deductions(request.deductions())
                .netSalary(net)
                .status("COMPUTED")
                .computedBy(userDetails.getUsername())
                .createdAt(LocalDateTime.now())
                .build());
    }

    @PostMapping("/payroll/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public PayrollRun approvePayroll(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        PayrollRun run = payrollRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payroll run not found."));
        sodService.assertPeriodOpen(ErpModule.HR_PAYROLL, run.getPeriodKey());
        run.setStatus("APPROVED");
        run.setApprovedBy(userDetails.getUsername());
        PayrollRun saved = payrollRepository.save(run);
        auditService.record(userDetails.getUsername(), "ADMIN", ErpModule.HR_PAYROLL,
                "PayrollRun", String.valueOf(id), "APPROVE_PAYROLL", "INFO",
                "Payroll approved for " + run.getPeriodKey(), "COMPUTED", "APPROVED");
        return saved;
    }

    @GetMapping("/payroll")
    @PreAuthorize("isAuthenticated()")
    public List<PayrollRun> listPayroll(@AuthenticationPrincipal UserDetails userDetails) {
        User actor = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        if (actor.getRole() == Role.ADMIN) {
            return payrollRepository.findAll();
        }
        return payrollRepository.findByEmployeeUsernameOrderByCreatedAtDesc(actor.getUsername());
    }

    public record LeaveApplyRequest(String leaveType, LocalDate startDate, LocalDate endDate, String substituteUsername, String reason) {}
    public record PayrollComputeRequest(String periodKey, String employeeUsername, Double grossSalary, Double deductions) {}
}
