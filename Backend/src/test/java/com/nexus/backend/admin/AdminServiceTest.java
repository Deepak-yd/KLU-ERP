package com.nexus.backend.admin;

import com.nexus.backend.dto.AdminUserRequest;
import com.nexus.backend.ids.InstitutionalIdService;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.CourseRepository;
import com.nexus.backend.repository.EnrollmentRepository;
import com.nexus.backend.repository.FacultyRepository;
import com.nexus.backend.repository.StudentRepository;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminServiceTest {
    @Test
    void allowsAdminUpdateWithoutChangingUsername() {
        UserRepository userRepository = mock(UserRepository.class);
        StudentRepository studentRepository = mock(StudentRepository.class);
        FacultyRepository facultyRepository = mock(FacultyRepository.class);
        User currentAdmin = User.builder().id(1L).username("admin").name("Admin").role(Role.ADMIN).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(currentAdmin));
        when(studentRepository.findByUser(currentAdmin)).thenReturn(Optional.empty());
        when(facultyRepository.findByUser(currentAdmin)).thenReturn(Optional.empty());

        AdminService service = new AdminService(
                userRepository,
                studentRepository,
                facultyRepository,
                mock(CourseRepository.class),
                mock(EnrollmentRepository.class),
                mock(InstitutionalIdService.class),
                mock(PasswordEncoder.class)
        );
        AdminUserRequest request = new AdminUserRequest();
        request.setRole(Role.ADMIN);
        request.setName("Updated Admin");

        var response = service.updateUser(1L, request);

        assertEquals("admin", response.username());
        assertEquals("Updated Admin", response.name());
        verify(userRepository).save(currentAdmin);
    }

    @Test
    void rejectsAdminUsernameAlreadyUsedByAnotherAccount() {
        UserRepository userRepository = mock(UserRepository.class);
        User currentAdmin = User.builder().id(1L).username("admin").name("Admin").role(Role.ADMIN).build();
        User existingUser = User.builder().id(2L).username("taken").name("Taken").role(Role.STUDENT).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(currentAdmin));
        when(userRepository.findByUsername("taken")).thenReturn(Optional.of(existingUser));

        AdminService service = new AdminService(
                userRepository,
                mock(StudentRepository.class),
                mock(FacultyRepository.class),
                mock(CourseRepository.class),
                mock(EnrollmentRepository.class),
                mock(InstitutionalIdService.class),
                mock(PasswordEncoder.class)
        );
        AdminUserRequest request = new AdminUserRequest();
        request.setRole(Role.ADMIN);
        request.setUsername("taken");
        request.setName("Updated Admin");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateUser(1L, request)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void preventsDeletingLastAdmin() {
        UserRepository userRepository = mock(UserRepository.class);
        User currentAdmin = User.builder().id(1L).username("admin").name("Admin").role(Role.ADMIN).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(currentAdmin));
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);

        AdminService service = new AdminService(
                userRepository,
                mock(StudentRepository.class),
                mock(FacultyRepository.class),
                mock(CourseRepository.class),
                mock(EnrollmentRepository.class),
                mock(InstitutionalIdService.class),
                mock(PasswordEncoder.class)
        );

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteUser(1L, "other-admin")
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(userRepository, never()).delete(any(User.class));
    }
}
