package com.nexus.backend.dto;

public record StudentProfileResponse(
        Long id,
        String institutionalId,
        String username,
        String name,
        String email,
        String phone,
        String department,
        Integer admissionYear,
        String applicationNumber,
        String tokenNumber,
        Double cgpa,
        Double feeDue,
        Integer attendancePercentage,
        Integer completionPercentage,
        Integer activeCoursesCount,
        Long courseId,
        String courseName,
        String hostelBlock,
        String roomNumber,
        boolean active,
        boolean suspended
) {
}
