package com.nexus.backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "Marks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Mark {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer marks;

    private String grade;

    @ManyToOne
    @JoinColumn(name = "studentId")
    private Student student;

    @ManyToOne
    @JoinColumn(name = "subjectId")
    private Subject subject;

    @Builder.Default
    @Column(name = "approval_status")
    private String approvalStatus = "DRAFT"; // DRAFT, VERIFIED, PUBLISHED

    @Column(name = "entered_by")
    private String enteredBy;

    @Column(name = "verified_by")
    private String verifiedBy;

    @Column(length = 64)
    private String semester;

    @Column(name = "course_code", length = 32)
    private String courseCode;
}
