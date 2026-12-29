package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "course_sections")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseSection {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String semester;

    @Column(name = "course_code", nullable = false, length = 32)
    private String courseCode;

    @Column(name = "course_name", nullable = false, length = 180)
    private String courseName;

    @Column(name = "section_code", nullable = false, length = 16)
    private String sectionCode; // e.g., S11, S12, S13

    @Column(name = "faculty_username", length = 64)
    private String facultyUsername;

    @Column(name = "faculty_name", nullable = false, length = 120)
    private String facultyName;

    @Column(name = "slot_code", length = 16)
    private String slotCode;

    @Column(name = "day_pattern", length = 64)
    private String dayPattern;

    @Column(name = "time_frame", length = 40)
    private String timeFrame;

    @Column(length = 40)
    private String room;

    @Builder.Default
    @Column(nullable = false)
    private int capacity = 60;

    @Builder.Default
    @Column(nullable = false, columnDefinition = "BOOLEAN NOT NULL DEFAULT TRUE")
    private boolean active = true;
}
