package com.nexus.backend.services;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ProcurementIndents")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProcurementIndent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "requested_by", nullable = false)
    private String requestedBy;

    @Column(name = "item_name", nullable = false)
    private String itemName;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "estimated_cost", nullable = false)
    private Double estimatedCost;

    @Column(nullable = false)
    private String status; // INDENTED, HOD_APPROVED, BUDGET_APPROVED, PO_ISSUED, GRN_ACCEPTED

    @Column(name = "budget_approved_by")
    private String budgetApprovedBy;

    @Column(name = "po_issued_by")
    private String poIssuedBy;

    @Column(name = "grn_received_by")
    private String grnReceivedBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
