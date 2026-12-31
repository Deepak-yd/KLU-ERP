package com.nexus.backend.analytics;

import com.nexus.backend.dto.AnalyticsResponse;
import com.nexus.backend.model.*;
import com.nexus.backend.repository.*;
import com.nexus.backend.services.HostelGatePass;
import com.nexus.backend.services.HostelGatePassRepository;
import com.nexus.backend.services.MaintenanceTicket;
import com.nexus.backend.services.MaintenanceTicketRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AnalyticsServiceTest {

    @Test
    void studentAndAdminAndWardenDashboardMetricsPopulateEvenWithoutMarksOrAttendanceLogs() {
        AttendanceRepository attRepo = mock(AttendanceRepository.class);
        MarkRepository markRepo = mock(MarkRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        CourseRepository courseRepo = mock(CourseRepository.class);
        SubjectRepository subjectRepo = mock(SubjectRepository.class);
        EnrollmentRepository enrollmentRepo = mock(EnrollmentRepository.class);
        CourseMaterialRepository materialRepo = mock(CourseMaterialRepository.class);
        AssignmentRepository assignmentRepo = mock(AssignmentRepository.class);
        HostelGatePassRepository passRepo = mock(HostelGatePassRepository.class);
        MaintenanceTicketRepository ticketRepo = mock(MaintenanceTicketRepository.class);
        AccessPackageRepository packageRepo = mock(AccessPackageRepository.class);

        User studentUser = User.builder().id(1L).username("26000019999").role(Role.STUDENT).hostelBlock("Tulip Block").build();
        User wardenUser = User.builder().id(2L).username("WRD0001").role(Role.WARDEN).hostelBlock("Tulip Block").build();
        Student student = Student.builder()
                .id(11L)
                .user(studentUser)
                .name("Aarav")
                .institutionalId("26000019999")
                .admissionYear(2024)
                .attendancePercentage(86)
                .cgpa(9.2)
                .feeDue(0.0)
                .build();
        Course course = Course.builder().id(5L).name("Data Structures").instructor("FAC01").category("Core").build();
        Enrollment enrollment = Enrollment.builder().id(8L).student(student).course(course).status("ACTIVE").build();
        HostelGatePass pass = HostelGatePass.builder()
                .id(3L)
                .studentUsername("26000019999")
                .hostelBlock("Tulip Block")
                .roomNo("304")
                .reason("Home visit")
                .outTime(LocalDateTime.now())
                .expectedReturn(LocalDateTime.now().plusDays(1))
                .status("REQUESTED")
                .build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(studentUser));
        when(userRepo.findByUsername("WRD0001")).thenReturn(Optional.of(wardenUser));
        when(userRepo.findAll()).thenReturn(List.of(studentUser, wardenUser));
        when(userRepo.findByRole(Role.STUDENT)).thenReturn(List.of(studentUser));
        when(studentRepo.findAll()).thenReturn(List.of(student));
        when(markRepo.findAll()).thenReturn(List.of());
        when(attRepo.findAll()).thenReturn(List.of());
        when(courseRepo.findAll()).thenReturn(List.of(course));
        when(courseRepo.count()).thenReturn(1L);
        when(subjectRepo.count()).thenReturn(1L);
        when(packageRepo.count()).thenReturn(4L);
        when(enrollmentRepo.findAll()).thenReturn(List.of(enrollment));
        when(materialRepo.findAll()).thenReturn(List.of());
        when(materialRepo.findAllByOrderByCreatedAtDesc()).thenReturn(List.of());
        when(assignmentRepo.findAll()).thenReturn(List.of());
        when(passRepo.findAll()).thenReturn(List.of(pass));
        when(passRepo.findTop5ByStudentUsernameOrderByOutTimeDesc("26000019999")).thenReturn(List.of(pass));
        when(passRepo.findTop5ByOrderByOutTimeDesc()).thenReturn(List.of(pass));
        when(ticketRepo.findAll()).thenReturn(List.of());

        AnalyticsService service = new AnalyticsService(
                attRepo, markRepo, studentRepo, userRepo,
                courseRepo, subjectRepo, enrollmentRepo, materialRepo, assignmentRepo,
                passRepo, ticketRepo, packageRepo
        );

        AnalyticsResponse studentDash = service.getAnalytics("26000019999");
        assertEquals("STUDENT", studentDash.role());
        assertEquals("PERSONAL", studentDash.scope());
        assertEquals(86.0, studentDash.summary().attendanceRate());
        assertEquals(1, studentDash.courses().size());
        assertEquals(1, studentDash.recentActivity().size());

        AnalyticsResponse wardenDash = service.getAnalytics("WRD0001");
        assertEquals("WARDEN", wardenDash.role());
        assertEquals("COHORT", wardenDash.scope());
        assertEquals(1L, wardenDash.campus().pendingGatePasses());
        assertTrue(wardenDash.courses().isEmpty());
        assertFalse(wardenDash.roleBreakdown().isEmpty());
        assertFalse(wardenDash.insights().isEmpty());
        assertNull(wardenDash.campus().averageCgpa());
        assertNull(wardenDash.summary().attendanceRate());
        wardenUser.setHostelBlock("Empty Block");
        AnalyticsResponse emptyWarden = service.getAnalytics("WRD0001");
        assertEquals(0L, emptyWarden.campus().pendingGatePasses());
        assertEquals(0L, emptyWarden.campus().totalStudents());
        assertTrue(emptyWarden.recentActivity().isEmpty());
        assertTrue(emptyWarden.roleBreakdown().isEmpty());

        assertTrue(studentDash.roleBreakdown().isEmpty());
    }
}
