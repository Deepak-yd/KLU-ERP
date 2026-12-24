package com.nexus.backend.services;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "LibraryBooks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LibraryBook {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String isbn;

    @Column(nullable = false)
    private String title;

    private String author;

    @Column(name = "available_copies", nullable = false)
    private int availableCopies;

    @Column(name = "issued_to_username")
    private String issuedToUsername;

    @Builder.Default
    @Column(name = "fine_amount", nullable = false)
    private Double fineAmount = 0.0;
}
