package com.nexus.backend.dto;

import com.nexus.backend.model.Role;
import com.nexus.backend.rbac.AccessPackageService;
import lombok.Data;

import java.util.List;

@Data
public class AdminUserRequest {
    private String username;
    private String password;
    private String name;
    private String email;
    private Role role;
    private String department;
    private String phone;
    private String hostelBlock;
    private String roomNumber;
    private Boolean active;
    private Long packageId;
    private Boolean customizePermissions;
    private List<AccessPackageService.PermissionEntryDto> permissionOverrides;
    private Integer admissionYear;
    private Long courseId;
    private Double cgpa;
    private Double feeDue;
    private Integer attendancePercentage;
    private Integer completionPercentage;
    private Integer activeCoursesCount;
    private Double feedbackScore;
    private Integer authoredModules;
    private Integer researchCitations;
    private String industrySyncPct;
}
