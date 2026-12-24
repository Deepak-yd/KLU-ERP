package com.nexus.backend.controller;

import com.nexus.backend.analytics.AnalyticsService;
import com.nexus.backend.dto.AnalyticsResponse;
import com.nexus.backend.model.ErpModule;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.rbac.RequirePermission;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/analytics", "/api/dashboard"})
@CrossOrigin(origins = "*")
public class AnalyticsController {
    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT', 'WARDEN')")
    @RequirePermission(module = ErpModule.ANALYTICS, action = PermissionAction.VIEW)
    public AnalyticsResponse getAnalytics(@AuthenticationPrincipal UserDetails userDetails) {
        return analyticsService.getAnalytics(userDetails.getUsername());
    }
}
