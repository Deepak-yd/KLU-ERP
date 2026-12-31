package com.nexus.backend.bootstrap;

import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Ensures at least one Admin account exists on an empty database so an
 * administrator can log in and manage Admin, Student, Faculty, and Warden users.
 */
// Legacy bootstrap disabled; AdminBootstrapRunner requires an explicit password.
public class AdminBootstrapInitializer implements CommandLineRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(AdminBootstrapInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccessPackageService accessPackageService;

    public AdminBootstrapInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AccessPackageService accessPackageService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.accessPackageService = accessPackageService;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.save(User.builder()
                    .username("admin")
                    .name("System Administrator")
                    .email("admin@klu.edu.in")
                    .password(passwordEncoder.encode("123"))
                    .role(Role.ADMIN)
                    .department("ADMIN")
                    .accessPackage(accessPackageService.getDefaultPackageForRole(Role.ADMIN))
                    .active(true)
                    .mfaEnabled(false)
                    .failedLoginAttempts(0)
                    .build());
            LOGGER.info("Initialized empty database with single admin account (username: admin).");
        }
    }
}
