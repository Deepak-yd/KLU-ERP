package com.nexus.backend.bootstrap;

import com.nexus.backend.academic.SemesterCourseRegistrationService;
import com.nexus.backend.rbac.AccessPackageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Ensures the 4 default access packages (Admin, Student, Faculty, Warden) exist
 * and every user has an assigned package on startup.
 */
@Component
@Order(1)
public class AccessPackageBootstrapInitializer implements CommandLineRunner {

    private static final Logger LOGGER = LoggerFactory.getLogger(AccessPackageBootstrapInitializer.class);

    private final AccessPackageService accessPackageService;

    @Autowired(required = false)
    private SemesterCourseRegistrationService semesterCourseRegistrationService;

    public AccessPackageBootstrapInitializer(AccessPackageService accessPackageService) {
        this.accessPackageService = accessPackageService;
    }

    @Override
    public void run(String... args) {
        accessPackageService.ensureDefaultPackages();
        if (semesterCourseRegistrationService != null) {
            semesterCourseRegistrationService.syncOfferingsAndSavedRegistrationsToErp();
        }
        LOGGER.info("Verified default access packages (ADMIN, STUDENT, FACULTY, WARDEN, ADMISSION) and synced ERP courses.");
    }
}
