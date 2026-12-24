package com.nexus.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "access_package_permissions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"package_id", "module"})
)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccessPackagePermission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id", nullable = false)
    private AccessPackage accessPackage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 64, columnDefinition = "VARCHAR(64)")
    private ErpModule module;

    @Enumerated(EnumType.STRING)
    @Column(name = "data_scope", nullable = false, length = 16, columnDefinition = "VARCHAR(16)")
    @Builder.Default
    private DataScope dataScope = DataScope.SELF;

    @Builder.Default
    @Column(name = "can_view", nullable = false)
    private boolean canView = false;

    @Builder.Default
    @Column(name = "can_create", nullable = false)
    private boolean canCreate = false;

    @Builder.Default
    @Column(name = "can_edit", nullable = false)
    private boolean canEdit = false;

    @Builder.Default
    @Column(name = "can_upload", nullable = false)
    private boolean canUpload = false;

    @Builder.Default
    @Column(name = "can_delete", nullable = false)
    private boolean canDelete = false;

    @Builder.Default
    @Column(name = "can_approve", nullable = false)
    private boolean canApprove = false;

    @Builder.Default
    @Column(name = "can_export", nullable = false)
    private boolean canExport = false;
}
