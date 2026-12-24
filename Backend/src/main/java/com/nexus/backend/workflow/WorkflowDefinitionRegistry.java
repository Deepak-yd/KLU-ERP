package com.nexus.backend.workflow;

import com.nexus.backend.model.DutyTagType;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.Role;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Component
public class WorkflowDefinitionRegistry {

    public record StepDefinition(
            int stepOrder,
            String label,
            Role approverRole,
            DutyTagType requiredDutyTag,
            int slaWorkingDays,
            Role escalationRole
    ) {}

    public record WorkflowDefinition(
            WorkflowType type,
            String title,
            ErpModule module,
            List<StepDefinition> steps
    ) {}

    private final Map<WorkflowType, WorkflowDefinition> definitions = new EnumMap<>(WorkflowType.class);

    public WorkflowDefinitionRegistry() {
        register(WorkflowType.W1_ADMISSION, "Student Admission", ErpModule.ADMISSION, List.of(
                new StepDefinition(1, "Admin Verification & Enrolment", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W2_SEMESTER_REGISTRATION, "Semester Registration", ErpModule.STUDENT_RECORDS, List.of(
                new StepDefinition(1, "Faculty Review", Role.FACULTY, null, 2, Role.ADMIN),
                new StepDefinition(2, "Admin Confirmation", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W3_ATTENDANCE_CONDONATION, "Attendance Condonation", ErpModule.ATTENDANCE, List.of(
                new StepDefinition(1, "Faculty Review", Role.FACULTY, null, 2, Role.ADMIN),
                new StepDefinition(2, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W4_INTERNAL_MARKS_RESULT, "Internal Marks & Result", ErpModule.EXAMINATION, List.of(
                new StepDefinition(1, "Admin Verification & Publish", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W5_FEE_WAIVER, "Fee Waiver / Concession", ErpModule.FEES, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W6_REFUND, "Fee Refund", ErpModule.FEES, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W7_STAFF_LEAVE, "Staff Leave", ErpModule.HR_PAYROLL, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W8_RECRUITMENT, "Staff Recruitment", ErpModule.HR_PAYROLL, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 3, Role.ADMIN)
        ));
        register(WorkflowType.W9_PAYROLL, "Monthly Payroll Run", ErpModule.HR_PAYROLL, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W10_PURCHASE, "Purchase & Procurement", ErpModule.PROCUREMENT_ASSETS, List.of(
                new StepDefinition(1, "Admin Approval", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W11_CERTIFICATE_TRANSCRIPT, "Certificate / Transcript", ErpModule.STUDENT_RECORDS, List.of(
                new StepDefinition(1, "Admin Issuance", Role.ADMIN, null, 2, Role.ADMIN)
        ));
        register(WorkflowType.W12_HOSTEL_GATE_PASS, "Hostel Gate Pass", ErpModule.HOSTEL, List.of(
                new StepDefinition(1, "Warden Approval", Role.WARDEN, null, 1, Role.ADMIN)
        ));
        register(WorkflowType.W13_MAINTENANCE_TICKET, "Maintenance Ticket", ErpModule.INFRASTRUCTURE, List.of(
                new StepDefinition(1, "Warden Resolution", Role.WARDEN, null, 3, Role.ADMIN)
        ));
        register(WorkflowType.W14_RESEARCH_PROJECT, "Research Project Proposal", ErpModule.RESEARCH, List.of(
                new StepDefinition(1, "Admin Sanction", Role.ADMIN, null, 3, Role.ADMIN)
        ));
        register(WorkflowType.W15_GRIEVANCE, "Grievance Redressal", ErpModule.STUDENT_SERVICES, List.of(
                new StepDefinition(1, "Admin Review", Role.ADMIN, null, 3, Role.ADMIN)
        ));
        register(WorkflowType.W16_ROLE_ACCESS_CHANGE, "Package / Access Change", ErpModule.USER_CONFIG, List.of(
                new StepDefinition(1, "Admin Configuration", Role.ADMIN, null, 1, Role.ADMIN)
        ));
        register(WorkflowType.W17_EXIT, "Student / Staff Exit", ErpModule.STUDENT_RECORDS, List.of(
                new StepDefinition(1, "Admin Clearance", Role.ADMIN, null, 2, Role.ADMIN)
        ));
    }

    private void register(WorkflowType type, String title, ErpModule module, List<StepDefinition> steps) {
        definitions.put(type, new WorkflowDefinition(type, title, module, steps));
    }

    public WorkflowDefinition get(WorkflowType type) {
        return definitions.get(type);
    }

    public List<WorkflowDefinition> getAll() {
        return List.copyOf(definitions.values());
    }
}
