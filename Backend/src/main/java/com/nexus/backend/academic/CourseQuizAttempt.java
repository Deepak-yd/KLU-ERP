package com.nexus.backend.academic;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
@Entity
@Table(name="course_quiz_attempts",uniqueConstraints=@UniqueConstraint(name="uk_quiz_student",columnNames={"quiz_id","student_username"}))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class CourseQuizAttempt {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(name="quiz_id",nullable=false) private Long quizId;
    @Column(name="student_username",nullable=false,length=64) private String studentUsername;
    @Lob @Column(nullable=false) private String answersJson;
    @Column(nullable=false) private int score;
    @Column(nullable=false) private int maxScore;
    @Column(nullable=false) private LocalDateTime submittedAt;
    @Column(length=16) private String reviewStatus;
    @Lob private String manualMarksJson;
}
