package com.nexus.backend.dto;

import com.nexus.backend.model.Role;
import com.nexus.backend.rbac.AccessPackageService;

import java.time.LocalDateTime;
import java.util.List;

public record AdminUserResponse(
        Long id,
        String username,
        String name,
        String email,
        Role role,
        boolean active,
        boolean suspended,
        String suspensionReason,
        LocalDateTime suspendedUntil,
        String phone,
        String hostelBlock,
        String roomNumber,
        Long packageId,
        String packageCode,
        String packageName,
        boolean hasCustomOverrides,
        List<AccessPackageService.PermissionEntryDto> effectivePermissions,
        String institutionalId,
        String department,
        Integer admissionYear,
        String applicationNumber,
        String tokenNumber,
        Long courseId,
        String courseName,
        Double cgpa,
        Double feeDue,
        Integer attendancePercentage,
        Integer completionPercentage,
        Integer activeCoursesCount,
        Double feedbackScore,
        Integer authoredModules,
        Integer researchCitations,
        String industrySyncPct
) {
}
