package com.nexus.backend.controller;

import com.nexus.backend.service.StudentOnboardingService;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/auth/onboarding")
public class StudentOnboardingController {

    private final StudentOnboardingService onboardingService;

    public StudentOnboardingController(StudentOnboardingService onboardingService) {
        this.onboardingService = onboardingService;
    }

    @PostMapping("/verify")
    public StudentOnboardingService.OnboardingVerifyResponse verify(@RequestBody VerifyRequest request) {
        return onboardingService.verify(
                request == null ? null : request.universityId(),
                request == null ? null : request.verificationCode()
        );
    }

    @PostMapping("/submit")
    public StudentOnboardingService.OnboardingSubmitResponse submit(
            @RequestBody StudentOnboardingService.OnboardingSubmitRequest request
    ) {
        return onboardingService.submit(request);
    }

    public record VerifyRequest(String universityId, String verificationCode) {}
}
