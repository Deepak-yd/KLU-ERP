package com.nexus.backend.academic;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name="course_exam_sessions", uniqueConstraints=@UniqueConstraint(name="uk_exam_session_student",columnNames={"quiz_id","student_username"}))
public class CourseExamSession {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(name="quiz_id",nullable=false) private Long quizId;
    @Column(name="student_username",nullable=false,length=64) private String studentUsername;
    @Column(nullable=false) private Instant startedAt;
    @Column(nullable=false) private Instant deadline;
    @Column(nullable=false) private Instant lastSeen;
    @Column(nullable=false) private String status="IN_PROGRESS";
    @Column(nullable=false,length=1024) private String draftJson;
    // Separate nullable field keeps deployed legacy MCQ drafts readable without altering their column.
    @Lob private String extendedDraftJson;
    @Column(nullable=false,length=12000) private String eventsJson="[]";
    @Column(nullable=false) private int violationCount;
    protected CourseExamSession() {}
    public CourseExamSession(Long quizId,String username,Instant startedAt,Instant deadline,String draftJson){
        this.quizId=quizId;this.studentUsername=username;this.startedAt=startedAt;this.deadline=deadline;this.draftJson="[]";this.extendedDraftJson=draftJson;this.lastSeen=startedAt;
    }
    public Long getId(){return id;}
    public Long getQuizId(){return quizId;}
    public String getStudentUsername(){return studentUsername;}
    public Instant getStartedAt(){return startedAt;}
    public Instant getDeadline(){return deadline;}
    public Instant getLastSeen(){return lastSeen;} public void setLastSeen(Instant value){lastSeen=value;}
    public String getStatus(){return status;} public void setStatus(String value){status=value;}
    public String getDraftJson(){return extendedDraftJson==null?draftJson:extendedDraftJson;} public void setDraftJson(String value){extendedDraftJson=value;}
    public String getEventsJson(){return eventsJson;} public void setEventsJson(String value){eventsJson=value;}
    public int getViolationCount(){return violationCount;} public void incrementViolationCount(){if(violationCount<Integer.MAX_VALUE)violationCount++;}
}
