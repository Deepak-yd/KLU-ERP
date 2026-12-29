package com.nexus.backend.dto;

public record StudentMarkResponse(
        Long id,
        String subject,
        String course,
        Integer marks,
        String grade,
        String semester,
        String courseCode
) {
}
