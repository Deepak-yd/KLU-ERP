package com.nexus.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "InstitutionalIdSequences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstitutionalIdSequence {
    @Id
    @Column(length = 16)
    private String sequenceKey;

    @Column(nullable = false)
    private Integer nextValue;
}
