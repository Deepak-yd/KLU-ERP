package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "LmsSubmissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LmsSubmission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "assignment_id", nullable = false)
    private Long assignmentId;

    @Column(name = "student_username", nullable = false)
    private String studentUsername;

    @Column(name = "submission_url", length = 1000)
    private String submissionUrl;

    @Lob @Column(name="submission_text") private String submissionText;
    @Column(length=1000) private String feedback;
    @Column(name="graded_at") private LocalDateTime gradedAt;

    @Column(name = "score")
    private Double score;

    @Column(name = "graded_by")
    private String gradedBy;

    @Column(nullable = false)
    private String status; // SUBMITTED, GRADED

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;
}
