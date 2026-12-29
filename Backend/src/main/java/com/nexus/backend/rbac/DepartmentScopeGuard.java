package com.nexus.backend.rbac;

import com.nexus.backend.model.DataScope;
import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Enforces DataScope (ALL, DEPT, SELF) across the 4 ERP roles:
 * ADMIN, STUDENT, FACULTY, WARDEN.
 */
@Component
public class DepartmentScopeGuard {

    public DataScope resolveDataScope(User user) {
        if (user == null || user.getRole() == null) {
            return DataScope.SELF;
        }
        return switch (user.getRole()) {
            case ADMIN, WARDEN, ADMISSION -> DataScope.ALL;
            case FACULTY -> DataScope.DEPT;
            case STUDENT -> DataScope.SELF;
        };
    }

    public String resolveEffectiveDepartment(User user, String requestedDepartmentId) {
        return resolveEffectiveDepartment(user, requestedDepartmentId, resolveDataScope(user));
    }

    public String resolveEffectiveDepartment(User user, String requestedDepartmentId, DataScope effectiveScope) {
        if (effectiveScope == DataScope.ALL) {
            return (requestedDepartmentId == null || requestedDepartmentId.isBlank()) ? null : requestedDepartmentId.trim();
        }
        if (effectiveScope == DataScope.DEPT) {
            String userDept = user.getDepartment();
            if (userDept == null || userDept.isBlank()) {
                return (requestedDepartmentId == null || requestedDepartmentId.isBlank()) ? null : requestedDepartmentId.trim();
            }
            if (requestedDepartmentId != null && !requestedDepartmentId.isBlank()
                    && !userDept.equalsIgnoreCase(requestedDepartmentId.trim())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Access denied: cannot query outside assigned department (" + userDept + ").");
            }
            return userDept;
        }
        return (requestedDepartmentId == null || requestedDepartmentId.isBlank()) ? null : requestedDepartmentId.trim();
    }

    public void assertDepartmentAccess(User user, String recordDepartment) {
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        DataScope scope = resolveDataScope(user);
        if (scope == DataScope.ALL) {
            return;
        }
        if (scope == DataScope.DEPT && user.getRole() == Role.FACULTY) {
            String userDept = user.getDepartment();
            if (userDept != null && !userDept.isBlank() && recordDepartment != null
                    && !userDept.equalsIgnoreCase(recordDepartment.trim())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Department scope violation: record belongs to a different department.");
            }
        }
    }

    public void assertOwnerAccess(User user, String ownerUsername) {
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (resolveDataScope(user) == DataScope.SELF) {
            if (ownerUsername == null || !user.getUsername().equalsIgnoreCase(ownerUsername)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Self-scope violation: you may only access your own records.");
            }
        }
    }

    public static <T> Specification<T> hasDepartment(String departmentField, String department) {
        return (root, query, cb) -> department == null || department.isBlank()
                ? cb.conjunction()
                : cb.equal(cb.upper(root.get(departmentField)), department.trim().toUpperCase());
    }

    public static <T> Specification<T> hasOwner(String ownerField, String ownerUsername) {
        return (root, query, cb) -> ownerUsername == null || ownerUsername.isBlank()
                ? cb.conjunction()
                : cb.equal(cb.lower(root.get(ownerField)), ownerUsername.trim().toLowerCase());
    }

    public <T> Specification<T> buildScopeSpecification(
            User user,
            String departmentField,
            String ownerField
    ) {
        DataScope scope = resolveDataScope(user);
        return switch (scope) {
            case ALL -> Specification.where(null);
            case DEPT -> hasDepartment(departmentField, user.getDepartment());
            case MOD -> Specification.where(null);
            case SELF -> ownerField != null
                    ? hasOwner(ownerField, user.getUsername())
                    : Specification.where(null);
            case NONE -> (root, query, cb) -> cb.disjunction();
        };
    }
}
