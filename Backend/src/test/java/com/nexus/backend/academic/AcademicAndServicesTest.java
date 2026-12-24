package com.nexus.backend.academic;

import com.nexus.backend.events.EventBusService;
import com.nexus.backend.model.Student;
import com.nexus.backend.rbac.AuditService;
import com.nexus.backend.rbac.PermissionMatrixService;
import com.nexus.backend.rbac.SegregationOfDutyService;
import com.nexus.backend.repository.*;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class AcademicAndServicesTest {

    @Test
    void hallTicketComplianceGateBlocksWhenAttendanceFeeOrLibraryFail() {
        AcademicExamController controller = new AcademicExamController(
                mock(UserRepository.class),
                mock(StudentRepository.class),
                mock(SubjectRepository.class),
                mock(AttendanceRepository.class),
                mock(MarkRepository.class),
                mock(CondonationRequestRepository.class),
                mock(CourseRegistrationRepository.class),
                mock(LmsSubmissionRepository.class),
                mock(PermissionMatrixService.class),
                mock(SegregationOfDutyService.class),
                mock(AuditService.class),
                mock(EventBusService.class)
        );

        Student blockedStudent = Student.builder()
                .institutionalId("24000010001")
                .name("Test Student")
                .attendancePercentage(68)
                .feeDue(5000.0)
                .build();

        var blocked = controller.evaluateHallTicket(blockedStudent, 150.0);
        assertFalse(blocked.eligible());
        assertNull(blocked.qrHash());
        assertEquals(3, blocked.blockers().size());

        Student eligibleStudent = Student.builder()
                .institutionalId("24000010002")
                .name("Cleared Student")
                .attendancePercentage(88)
                .feeDue(0.0)
                .build();

        var eligible = controller.evaluateHallTicket(eligibleStudent, 0.0);
        assertTrue(eligible.eligible());
        assertNotNull(eligible.qrHash());
        assertTrue(eligible.blockers().isEmpty());
    }
}
