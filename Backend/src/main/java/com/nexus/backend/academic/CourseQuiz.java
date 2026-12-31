package com.nexus.backend.academic;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name="course_quizzes")
public class CourseQuiz {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=64) private String semester;
    @Column(nullable=false,length=32) private String courseCode;
    @Column(nullable=false,length=16) private String sectionCode;
    @Column(nullable=false,length=180) private String title;
    @Lob @Column(nullable=false) private String questionsJson;
    @Column(nullable=false,length=64) private String createdBy;
    @Column(nullable=false) private LocalDateTime closesAt;
    @Column(nullable=false) private boolean published;
    // Nullable for older, non-proctored coursework quizzes.
    private Instant opensAt;
    private Instant scheduledClosesAt;
    private Integer durationMinutes;
    @Version private Long version;
    protected CourseQuiz() {}
    public Long getId(){return id;}
    public String getSemester(){return semester;} public void setSemester(String value){semester=value;}
    public String getCourseCode(){return courseCode;} public void setCourseCode(String value){courseCode=value;}
    public String getSectionCode(){return sectionCode;} public void setSectionCode(String value){sectionCode=value;}
    public String getTitle(){return title;} public void setTitle(String value){title=value;}
    public String getQuestionsJson(){return questionsJson;} public void setQuestionsJson(String value){questionsJson=value;}
    public String getCreatedBy(){return createdBy;} public void setCreatedBy(String value){createdBy=value;}
    public LocalDateTime getClosesAt(){return closesAt;} public void setClosesAt(LocalDateTime value){closesAt=value;}
    public boolean isPublished(){return published;} public void setPublished(boolean value){published=value;}
    public Instant getOpensAt(){return opensAt;} public void setOpensAt(Instant value){opensAt=value;}
    public Instant getScheduledClosesAt(){return scheduledClosesAt;} public void setScheduledClosesAt(Instant value){scheduledClosesAt=value;}
    public Integer getDurationMinutes(){return durationMinutes;} public void setDurationMinutes(Integer value){durationMinutes=value;}
    public boolean isProtectedExam(){return opensAt!=null&&scheduledClosesAt!=null&&durationMinutes!=null;}
}
