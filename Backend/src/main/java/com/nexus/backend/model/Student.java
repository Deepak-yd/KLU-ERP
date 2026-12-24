package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "Students")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Student {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "institutional_id", nullable = false, unique = true, length = 64)
    private String institutionalId;

    @Column(name = "application_number", length = 32)
    private String applicationNumber;

    @Column(name = "token_number", unique = true, length = 32)
    private String tokenNumber;

    @Column(nullable = false)
    private Integer admissionYear;

    private String branch;

    @OneToOne
    @JoinColumn(name = "userId")
    private User user;

    @ManyToOne
    @JoinColumn(name = "courseId")
    private Course course;

    // Additional fields mapped from frontend requirements
    private Double cgpa;
    private Double feeDue;
    private Integer attendancePercentage;
    private Integer completionPercentage;
    private Integer activeCoursesCount;
}
