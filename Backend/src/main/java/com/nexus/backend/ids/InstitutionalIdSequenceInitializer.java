package com.nexus.backend.ids;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(0)
public class InstitutionalIdSequenceInitializer implements ApplicationRunner {
    private final InstitutionalIdService institutionalIdService;

    public InstitutionalIdSequenceInitializer(InstitutionalIdService institutionalIdService) {
        this.institutionalIdService = institutionalIdService;
    }

    @Override
    public void run(ApplicationArguments args) {
        institutionalIdService.initializeSequences();
    }
}
