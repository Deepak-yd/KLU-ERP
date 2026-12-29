package com.nexus.backend.dto;

import java.time.LocalDate;

public record StudentAttendanceResponse(
        Long id,
        String subject,
        String status,
        LocalDate date,
        String semester,
        String courseCode,
        String sectionCode,
        String facultyName
) {
}
