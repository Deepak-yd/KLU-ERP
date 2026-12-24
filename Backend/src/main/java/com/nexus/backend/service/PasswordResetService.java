package com.nexus.backend.service;

import com.nexus.backend.model.PasswordResetToken;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.PasswordResetTokenRepository;
import com.nexus.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

@Service
public class PasswordResetService {
    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(30);
    private static final int PASSWORD_MIN_LENGTH = 12;

    private final JavaMailSender mailSender;
    private final String mailFrom;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final SecureRandom secureRandom = new SecureRandom();
    private final String frontendUrl;
    private final UserRepository userRepository;

    public PasswordResetService(
            JavaMailSender mailSender,
            @Value("${app.mail.from}") String mailFrom,
            PasswordEncoder passwordEncoder,
            PasswordResetTokenRepository resetTokenRepository,
            @Value("${app.frontend-url}") String frontendUrl,
            UserRepository userRepository
    ) {
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
        this.passwordEncoder = passwordEncoder;
        this.resetTokenRepository = resetTokenRepository;
        this.frontendUrl = frontendUrl;
        this.userRepository = userRepository;
    }

    @Transactional
    public void requestReset(String accountIdentifier) {
        if (accountIdentifier == null || accountIdentifier.isBlank()) {
            return;
        }

        User user = userRepository.findByUsername(accountIdentifier.trim())
                .or(() -> userRepository.findByEmailIgnoreCase(accountIdentifier.trim()))
                .filter(account -> account.getRole() == Role.STUDENT)
                .filter(account -> account.getEmail() != null && !account.getEmail().isBlank())
                .orElse(null);
        if (user == null) {
            return;
        }

        Instant now = Instant.now();
        if (resetTokenRepository.existsByUserAndCreatedAtAfter(user, now.minus(Duration.ofMinutes(1)))) {
            return;
        }

        byte[] tokenBytes = new byte[32];
        secureRandom.nextBytes(tokenBytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);

        resetTokenRepository.deleteByUser(user);
        resetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(hashToken(token))
                .expiresAt(now.plus(TOKEN_LIFETIME))
                .createdAt(now)
                .build());

        String resetUrl = frontendUrl.replaceAll("/+$", "")
                + "/reset-password?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(user.getEmail());
        message.setSubject("Reset your KLU ERP password");
        message.setText("Use this one-time link within 30 minutes to reset your password:\n\n"
                + resetUrl + "\n\nIf you did not request this, you can ignore this email.");
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            // Keep the response indistinguishable from unknown accounts to prevent account enumeration.
            throw new PasswordResetDeliveryException(exception);
        }
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        if (token == null || token.isBlank() || newPassword == null
                || newPassword.length() < PASSWORD_MIN_LENGTH) {
            throw new ResponseStatusException(
                    BAD_REQUEST, "Use a valid reset link and a password of at least 12 characters."
            );
        }

        PasswordResetToken resetToken = resetTokenRepository
                .findByTokenHashAndExpiresAtAfter(hashToken(token), Instant.now())
                .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Reset link is invalid or expired."));

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        resetTokenRepository.deleteByUser(user);
    }

    private String hashToken(String token) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    public static class PasswordResetDeliveryException extends RuntimeException {
        public PasswordResetDeliveryException(MailException cause) {
            super(cause);
        }
    }
}
