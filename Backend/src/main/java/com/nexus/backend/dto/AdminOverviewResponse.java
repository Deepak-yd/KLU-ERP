package com.nexus.backend.dto;

import java.util.List;

public record AdminOverviewResponse(
        long totalUsers,
        long totalStudents,
        long totalFaculty,
        long totalWardens,
        long totalAdmissions,
        long totalAdmins,
        long totalCourses,
        long totalEnrollments,
        long totalPackages,
        List<YearDepartmentCount> studentsByYearAndDepartment
) {
    public record YearDepartmentCount(int admissionYear, String department, long count) {
    }
}
