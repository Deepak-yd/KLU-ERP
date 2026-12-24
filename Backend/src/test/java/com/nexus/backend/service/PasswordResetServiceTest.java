package com.nexus.backend.service;

import com.nexus.backend.model.PasswordResetToken;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.PasswordResetTokenRepository;
import com.nexus.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import org.mockito.ArgumentCaptor;

class PasswordResetServiceTest {
    @Test
    void sendsOneTimeResetLinkAndChangesOnlyThePasswordHash() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        PasswordResetTokenRepository tokenRepository = mock(PasswordResetTokenRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        User student = User.builder()
                .id(12L)
                .username("2600031114")
                .email("student@example.test")
                .role(Role.STUDENT)
                .password("old-hash")
                .build();
        when(userRepository.findByUsername(student.getUsername())).thenReturn(Optional.of(student));
        when(passwordEncoder.encode("a-strong-new-password")).thenReturn("new-hash");

        PasswordResetService service = new PasswordResetService(
                mailSender, "noreply@example.test", passwordEncoder, tokenRepository,
                "https://portal.example.test", userRepository
        );

        service.requestReset(student.getUsername());

        verify(tokenRepository).deleteByUser(student);
        ArgumentCaptor<PasswordResetToken> savedToken = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokenRepository).save(savedToken.capture());
        ArgumentCaptor<SimpleMailMessage> mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(mail.capture());
        Matcher tokenMatcher = Pattern.compile("[?&]token=([A-Za-z0-9_-]+)")
                .matcher(mail.getValue().getText());
        assertTrue(tokenMatcher.find());
        String rawToken = tokenMatcher.group(1);
        assertNotEquals(rawToken, savedToken.getValue().getTokenHash());

        when(tokenRepository.findByTokenHashAndExpiresAtAfter(any(), any()))
                .thenReturn(Optional.of(PasswordResetToken.builder().user(student).build()));
        service.resetPassword(rawToken, "a-strong-new-password");

        assertEquals("new-hash", student.getPassword());
        verify(userRepository).save(student);
        verify(tokenRepository, times(2)).deleteByUser(student);
    }

    @Test
    void doesNotSendResetEmailForUnknownAccount() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        UserRepository userRepository = mock(UserRepository.class);
        when(userRepository.findByUsername("missing")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("missing")).thenReturn(Optional.empty());

        PasswordResetService service = new PasswordResetService(
                mailSender, "noreply@example.test", mock(PasswordEncoder.class),
                mock(PasswordResetTokenRepository.class), "https://portal.example.test",
                userRepository
        );

        service.requestReset("missing");

        verifyNoInteractions(mailSender);
    }
}
