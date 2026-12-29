package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "CourseRegistrations")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseRegistration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(nullable = false)
    private String semester;

    @Column(name = "course_code", nullable = false)
    private String courseCode;

    @Column(name = "course_name", length = 180)
    private String courseName;

    @Column(name = "registration_mode", length = 64)
    private String registrationMode;

    @Column(name = "section_code", length = 16)
    private String sectionCode;

    @Column(name = "faculty_username", length = 64)
    private String facultyUsername;

    @Column(name = "slot_code", length = 16)
    private String slotCode;

    @Column(name = "day_pattern", length = 64)
    private String dayPattern;

    @Column(name = "time_frame", length = 40)
    private String timeFrame;

    @Column(length = 40)
    private String room;

    @Column(length = 120)
    private String instructor;

    @Column(nullable = false)
    private int credits;

    @Column(nullable = false)
    private String status; // REGISTERED, SUBMITTED, MENTOR_APPROVED, CONFIRMED, REJECTED

    @Column(name = "mentor_approved_by")
    private String mentorApprovedBy;

    @Column(name = "confirmed_by")
    private String confirmedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
