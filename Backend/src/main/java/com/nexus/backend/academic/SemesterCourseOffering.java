package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "semester_course_offerings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SemesterCourseOffering {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String semester;

    @Column(name = "registration_mode", nullable = false, length = 64)
    private String registrationMode; // Regular Course Registration, Betterment Course Registration, etc.

    @Column(name = "course_code", nullable = false, length = 32)
    private String courseCode;

    @Column(name = "course_name", nullable = false, length = 180)
    private String courseName;

    @Column(nullable = false)
    private int credits;

    @Column(length = 24)
    private String ltp;

    @Column(length = 120)
    private String department;

    @Column(name = "slot_code", length = 16)
    private String slotCode; // A1..G1 or WEEKEND

    @Column(name = "day_pattern", length = 64)
    private String dayPattern; // e.g. "MON,WED,FRI"

    @Column(name = "time_frame", length = 40)
    private String timeFrame; // e.g. "09:00 - 10:00"

    @Column(length = 40)
    private String room;

    @Column(length = 120)
    private String instructor;

    @Builder.Default
    @Column(nullable = false, columnDefinition = "BOOLEAN NOT NULL DEFAULT TRUE")
    private boolean active = true;
}
