package com.nexus.backend.controller;

import com.nexus.backend.dto.StudentDossierResponse;
import com.nexus.backend.dto.StudentProfileResponse;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.Student;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.*;
import org.junit.jupiter.api.Test;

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
                .id(1L).username("2400031114").name("Aarav Sharma").email("aarav@klu.edu.in")
                .role(Role.STUDENT).hostelBlock("Tulip Block").roomNumber("304").active(true).build();
        User u2 = User.builder()
                .id(2L).username("2400032222").name("Diya Nair").email("diya@klu.edu.in")
                .role(Role.STUDENT).active(true).suspended(true).build();

        Student s1 = Student.builder().id(10L).institutionalId("2400031114").name("Aarav Sharma")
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
        assertEquals("2400031114", dossier.student().institutionalId());
        assertEquals("Tulip Block", dossier.student().hostelBlock());
        assertNotNull(dossier.extendedProfile());
        assertFalse(dossier.suspended());
    }
}
