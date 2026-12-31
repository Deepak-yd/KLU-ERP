package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name="course_quizzes")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class CourseQuiz {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=64) private String semester;
    @Column(nullable=false,length=32) private String courseCode;
    @Column(nullable=false,length=16) private String sectionCode;
    @Column(nullable=false,length=180) private String title;
    @Lob @Column(nullable=false) private String questionsJson;
    @Column(nullable=false,length=64) private String createdBy;
    @Column(nullable=false) private LocalDateTime closesAt;
    @Column(nullable=false) @Builder.Default private boolean published=false;
    @Version private Long version;
}
