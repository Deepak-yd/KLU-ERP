package com.nexus.backend.institution;
import jakarta.persistence.*;
import lombok.*;
@Entity
@Table(name="institution_nodes",uniqueConstraints=@UniqueConstraint(name="uk_institution_type_code",columnNames={"node_type","code"}))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class InstitutionNode {
 public enum Type { UNIVERSITY,CAMPUS,SCHOOL,DEPARTMENT,PROGRAMME,SPECIALIZATION,REGULATION,BATCH,SECTION,BUILDING,CLASSROOM,LABORATORY }
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Enumerated(EnumType.STRING) @Column(name="node_type",nullable=false,length=32) private Type type;
 @Column(nullable=false,length=32) private String code;
 @Column(nullable=false,length=180) private String name;
 @Column(name="parent_id") private Long parentId;
 @Column(nullable=false) @Builder.Default private boolean active=true;
 private Integer capacity;
 @Version private Long version;
}
