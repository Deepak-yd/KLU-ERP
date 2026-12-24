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

    @Column(nullable = false)
    private int credits;

    @Column(nullable = false)
    private String status; // SUBMITTED, MENTOR_APPROVED, CONFIRMED, REJECTED

    @Column(name = "mentor_approved_by")
    private String mentorApprovedBy;

    @Column(name = "confirmed_by")
    private String confirmedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
