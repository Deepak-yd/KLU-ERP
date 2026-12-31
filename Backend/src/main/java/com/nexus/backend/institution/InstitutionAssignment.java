package com.nexus.backend.institution;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
@Entity
@Table(name="institution_assignments")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class InstitutionAssignment {
 public enum Responsibility { DEAN,HOD,PROGRAM_COORDINATOR,ACADEMIC_COORDINATOR,COURSE_COORDINATOR,FACULTY_ADVISOR,CLASS_INCHARGE,FINANCE_OFFICER,EXAM_CONTROLLER,ADMISSION_OFFICER,REGISTRAR,LIBRARIAN,WARDEN,HOSTEL_MANAGER,TRANSPORT_MANAGER,PLACEMENT_OFFICER,CRT_TRAINER,COUNSELLOR,CLUB_COORDINATOR,HR_MANAGER,INFRASTRUCTURE_MANAGER,SUPPORT_AGENT,SECURITY_OFFICER,ACCOUNTANT,EXAM_COORDINATOR,UNIVERSITY_ADMIN,SUPER_ADMIN,PARENT,ALUMNI }
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,length=64) private String username;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=40) private Responsibility responsibility;
 @Column(nullable=false) private Long scopeId;
 @Column(nullable=false) private LocalDate startsOn;
 private LocalDate endsOn;
 @Column(nullable=false,length=300) private String reason;
 @Column(nullable=false,length=64) private String assignedBy;
 @Column(nullable=false) @Builder.Default private boolean active=true;
 public boolean effective(LocalDate day){return active&&!day.isBefore(startsOn)&&(endsOn==null||!day.isAfter(endsOn));}
}
