package com.nexus.backend.academic;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "academic_terms")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AcademicTerm {
    public enum State { DRAFT, CONFIGURED, COURSE_OFFERING_OPEN, FACULTY_AUTHORIZATION_OPEN,
        REGISTRATION_OPEN, REGISTRATION_CLOSED, CLASSES_ACTIVE, EXAMINATION_ACTIVE,
        RESULT_PROCESSING, RESULTS_PUBLISHED, COMPLETED, ARCHIVED }
    @Id @Column(length = 64) private String code;
    @Column(nullable = false) private LocalDateTime startsAt;
    @Column(nullable = false) private LocalDateTime endsAt;
    @Column(nullable = false) private LocalDateTime registrationStartsAt;
    @Column(nullable = false) private LocalDateTime registrationEndsAt;
    @Column(nullable = false) private int maxCredits;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 40) private State state;
    @Version private Long version;
    public boolean registrationOpen(LocalDateTime now) {
        return state == State.REGISTRATION_OPEN && !now.isBefore(registrationStartsAt)
                && now.isBefore(registrationEndsAt);
    }
}
