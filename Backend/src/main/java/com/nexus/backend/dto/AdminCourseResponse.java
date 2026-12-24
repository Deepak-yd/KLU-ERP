package com.nexus.backend.dto;

public record AdminCourseResponse(
        Long id,
        String name,
        String instructor,
        String category,
        String complexity,
        Float rating,
        long enrollments
) {
}
