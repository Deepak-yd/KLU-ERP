package com.nexus.backend.governance;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "ParentStudentLinks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParentStudentLink {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "parent_username", nullable = false)
    private String parentUsername;

    @Column(name = "student_institutional_id", nullable = false)
    private String studentInstitutionalId;

    private String relationship;
}
