package com.nexus.backend.bootstrap;

import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("admin-bootstrap")
public class AdminBootstrapRunner implements CommandLineRunner {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminPassword;
    private final com.nexus.backend.rbac.AccessPackageService accessPackageService;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            com.nexus.backend.rbac.AccessPackageService accessPackageService,
            @Value("${KLU_ERP_ADMIN_PASSWORD:}") String adminPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminPassword = adminPassword;
        this.accessPackageService=accessPackageService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        User existing = userRepository.findByUsername("admin").orElse(null);
        if (existing != null) {
            if (existing.getRole() != Role.ADMIN) {
                throw new IllegalStateException("The username 'admin' already belongs to a non-admin account.");
            }
            return;
        }
        if (adminPassword == null || adminPassword.length() < 12) {
            throw new IllegalStateException("Set KLU_ERP_ADMIN_PASSWORD to a unique password of at least 12 characters.");
        }
        userRepository.save(User.builder()
                .username("admin")
                .name("KLU ERP Administrator")
                .email("admin@klu.local")
                .password(passwordEncoder.encode(adminPassword))
                .role(Role.ADMIN)
                .department("ADMIN")
                .accessPackage(accessPackageService.getDefaultPackageForRole(Role.ADMIN))
                .build());
    }
}
