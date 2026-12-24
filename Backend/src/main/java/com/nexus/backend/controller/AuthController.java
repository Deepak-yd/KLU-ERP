package com.nexus.backend.controller;

import com.nexus.backend.dto.*;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.DepartmentScopeGuard;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import com.nexus.backend.repository.UserRepository;
import com.nexus.backend.security.JwtUtils;
import com.nexus.backend.service.PasswordResetService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/auth")
@Slf4j
public class AuthController {
    @Autowired
    AuthenticationManager authenticationManager;

    @Autowired
    UserRepository userRepository;

    @Autowired
    JwtUtils jwtUtils;

    @Autowired
    PasswordResetService passwordResetService;

    @Autowired
    DepartmentScopeGuard departmentScopeGuard;

    @Autowired
    DutyTagAssignmentRepository dutyTagRepository;

    @PostMapping("/password-reset/request")
    public ResponseEntity<?> requestPasswordReset(@RequestBody PasswordResetRequest request) {
        try {
            passwordResetService.requestReset(request.getAccountIdentifier());
        } catch (PasswordResetService.PasswordResetDeliveryException exception) {
            log.error("Password reset email delivery failed.", exception.getCause());
        }
        return ResponseEntity.ok(Map.of(
                "message", "If a student account matches, a reset link will be sent to its registered email address."
        ));
    }

    @PostMapping("/password-reset/confirm")
    public ResponseEntity<?> confirmPasswordReset(@RequestBody PasswordResetConfirmRequest request) {
        passwordResetService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(Map.of("message", "Password reset successfully."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@RequestBody LoginRequest loginRequest) {
        if (loginRequest == null || loginRequest.getUsername() == null || loginRequest.getPassword() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username and password are required."));
        }
        String username = loginRequest.getUsername().trim();
        log.info("Attempting login for user: {}", username);
        try {
            User existing = userRepository.findByUsername(username).orElse(null);
            if (existing != null && !existing.isActive()) {
                return ResponseEntity.status(403).body(Map.of("message", "This account has been deactivated by the administrator."));
            }

            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, loginRequest.getPassword()));
            SecurityContextHolder.getContext().setAuthentication(authentication);

            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found."));
            LocalDate today = LocalDate.now();
            List<String> dutyTags = user.getId() == null ? List.of()
                    : dutyTagRepository.findByUserIdAndActiveTrue(user.getId()).stream()
                            .filter(t -> t.isCurrentlyActive(today))
                            .map(t -> t.getTagType().name())
                            .toList();
            String jwt = jwtUtils.generateTokenForUser(user, departmentScopeGuard.resolveDataScope(user), dutyTags);
            log.info("Login successful for user: {} (role: {})", username, user.getRole());
            return ResponseEntity.ok(new JwtResponse(jwt, JwtResponse.AuthenticatedUser.from(user)));
        } catch (Exception e) {
            log.error("Login failed for user: {}. Error: {}", username, e.getMessage());
            return ResponseEntity.status(401).body(Map.of("message", "Invalid credentials. Please check your username and password."));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser() {
        return ResponseEntity.status(403).body(Map.of(
                "message", "Public registration is disabled. Please contact the administrator to create an account."
        ));
    }
}
