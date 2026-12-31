package com.nexus.backend.controller;

import com.nexus.backend.dto.StudentAttendanceResponse;
import com.nexus.backend.dto.StudentDossierResponse;
import com.nexus.backend.dto.StudentProfileResponse;
import com.nexus.backend.model.Attendance;
import com.nexus.backend.model.AttendanceStatus;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.Subject;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StudentControllerTest {

    @Test
    void studentListQueryFilterAndDossierLoadCleanly() {
        AttendanceRepository attRepo = mock(AttendanceRepository.class);
        MarkRepository markRepo = mock(MarkRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        User u1 = User.builder()
                .id(1L).username("26000019999").name("Aarav Sharma").email("aarav@klu.edu.in")
                .role(Role.STUDENT).hostelBlock("Tulip Block").roomNumber("304").active(true).build();
        User u2 = User.builder()
                .id(2L).username("2400032222").name("Diya Nair").email("diya@klu.edu.in")
                .role(Role.STUDENT).active(true).suspended(true).build();

        Student s1 = Student.builder().id(10L).institutionalId("26000019999").name("Aarav Sharma")
                .branch("Computer Science").admissionYear(2024).cgpa(9.3).attendancePercentage(90).user(u1).build();
        Student s2 = Student.builder().id(11L).institutionalId("2400032222").name("Diya Nair")
                .branch("Electronics").admissionYear(2024).cgpa(8.7).attendancePercentage(82).user(u2).build();

        when(studentRepo.findAll()).thenReturn(List.of(s1, s2));
        when(studentRepo.findById(10L)).thenReturn(Optional.of(s1));
        when(attRepo.findByStudentId(10L)).thenReturn(List.of());
        when(markRepo.findByStudentId(10L)).thenReturn(List.of());

        StudentController controller = new StudentController(attRepo, markRepo, studentRepo, userRepo);

        List<StudentProfileResponse> filtered = controller.listStudents("aarav");
        assertEquals(1, filtered.size());
        assertEquals("Tulip Block", filtered.get(0).hostelBlock());

        List<StudentProfileResponse> all = controller.listStudents(null);
        assertEquals(2, all.size());
        assertTrue(all.get(1).suspended());

        StudentDossierResponse dossier = controller.getStudentDossier(10L);
        assertEquals("26000019999", dossier.student().institutionalId());
        assertEquals("Tulip Block", dossier.student().hostelBlock());
        assertNotNull(dossier.extendedProfile());
        assertFalse(dossier.suspended());
    }

    @Test
    void studentAttendanceFiltersByYearSemesterAndRegisteredCourseCode() {
        AttendanceRepository attRepo = mock(AttendanceRepository.class);
        MarkRepository markRepo = mock(MarkRepository.class);
        StudentRepository studentRepo = mock(StudentRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        User u1 = User.builder().id(1L).username("26000019999").name("Aarav Sharma").role(Role.STUDENT).build();
        Student s1 = Student.builder().id(10L).institutionalId("26000019999").name("Aarav Sharma").user(u1).build();
        Subject os = Subject.builder().id(1L).code("24CS2101").name("Operating Systems").build();
        Subject dbms = Subject.builder().id(2L).code("24CS2202").name("Database Systems").build();

        when(userRepo.findByUsername("26000019999")).thenReturn(Optional.of(u1));
        when(studentRepo.findByUser(u1)).thenReturn(Optional.of(s1));
        when(attRepo.findByStudentId(10L)).thenReturn(List.of(
                Attendance.builder().id(1L).student(s1).subject(os).courseCode("24CS2101").semester("2026-27 ODD").status(AttendanceStatus.PRESENT).date(LocalDate.of(2026, 8, 10)).build(),
                Attendance.builder().id(2L).student(s1).subject(dbms).courseCode("24CS2202").semester("2026-27 ODD").status(AttendanceStatus.ABSENT).date(LocalDate.of(2026, 8, 11)).build(),
                Attendance.builder().id(3L).student(s1).subject(os).courseCode("24CS2101").semester("2025-26 EVEN").status(AttendanceStatus.PRESENT).date(LocalDate.of(2026, 2, 10)).build()
        ));

        StudentController controller = new StudentController(attRepo, markRepo, studentRepo, userRepo);
        UserDetails principal = org.springframework.security.core.userdetails.User
                .withUsername("26000019999").password("x").roles("STUDENT").build();

        List<StudentAttendanceResponse> filtered = controller.getMyAttendance("2026-2027", "Odd Sem", "24CS2101", principal);
        assertEquals(1, filtered.size());
        assertEquals("24CS2101", filtered.get(0).courseCode());
        assertEquals("PRESENT", filtered.get(0).status());
    }
}
