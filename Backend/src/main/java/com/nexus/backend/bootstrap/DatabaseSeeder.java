package com.nexus.backend.bootstrap;

import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.rbac.AccessPackageService;
import com.nexus.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opt-in demo seeder for local testing across the 4 supported roles only:
 * ADMIN, STUDENT, FACULTY, and WARDEN.
 */
@Component
@ConditionalOnProperty(name = "app.seed-demo-data", havingValue = "true", matchIfMissing = false)
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final UserRepository userRepository;
    private final AccessPackageService accessPackageService;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(
            UserRepository userRepository,
            AccessPackageService accessPackageService,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.accessPackageService = accessPackageService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        accessPackageService.ensureDefaultPackages();
        String encoded = passwordEncoder.encode("123");
        seedIfMissing("admin", "System Administrator", "admin@klu.edu.in", Role.ADMIN, "ADMIN", encoded);
        LOGGER.info("Opt-in seeder verified default access packages for the 4 roles (ADMIN, STUDENT, FACULTY, WARDEN).");
    }

    private void seedIfMissing(String username, String name, String email, Role role, String dept, String password) {
        if (userRepository.findByUsername(username).isEmpty()) {
            userRepository.save(User.builder()
                    .username(username)
                    .name(name)
                    .email(email)
                    .password(password)
                    .role(role)
                    .department(dept)
                    .accessPackage(accessPackageService.getDefaultPackageForRole(role))
                    .active(true)
                    .build());
        }
    }
}
