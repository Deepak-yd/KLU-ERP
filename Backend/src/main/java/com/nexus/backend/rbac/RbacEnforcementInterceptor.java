package com.nexus.backend.rbac;

import com.nexus.backend.model.DutyTagType;
import com.nexus.backend.model.PermissionAction;
import com.nexus.backend.model.User;
import com.nexus.backend.repository.DutyTagAssignmentRepository;
import com.nexus.backend.repository.PeriodLockRepository;
import com.nexus.backend.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class RbacEnforcementInterceptor implements HandlerInterceptor {

    private final UserRepository userRepository;
    private final PermissionMatrixService permissionMatrixService;
    private final DutyTagAssignmentRepository dutyTagRepository;
    private final PeriodLockRepository periodLockRepository;

    public RbacEnforcementInterceptor(
            UserRepository userRepository,
            PermissionMatrixService permissionMatrixService,
            DutyTagAssignmentRepository dutyTagRepository,
            PeriodLockRepository periodLockRepository
    ) {
        this.userRepository = userRepository;
        this.permissionMatrixService = permissionMatrixService;
        this.dutyTagRepository = dutyTagRepository;
        this.periodLockRepository = periodLockRepository;
    }

    @Override
    public boolean preHandle(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull Object handler
    ) {
        if (!(handler instanceof HandlerMethod method)) {
            return true;
        }
        RequirePermission annotation = method.getMethodAnnotation(RequirePermission.class);
        if (annotation == null) {
            annotation = method.getBeanType().getAnnotation(RequirePermission.class);
        }
        if (annotation == null) {
            return true;
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }

        User user = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));

        if (!permissionMatrixService.hasPermission(user, annotation.module(), annotation.action())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Missing permission " + annotation.module() + ":" + annotation.action());
        }

        if (annotation.requiredAnyDutyTag().length > 0 && !user.getRole().isAdmin()) {
            LocalDate today = LocalDate.now();
            Set<DutyTagType> activeTags = dutyTagRepository.findByUserIdAndActiveTrue(user.getId()).stream()
                    .filter(t -> t.isCurrentlyActive(today))
                    .map(t -> t.getTagType())
                    .collect(Collectors.toSet());
            boolean hasTag = Arrays.stream(annotation.requiredAnyDutyTag()).anyMatch(activeTags::contains);
            if (!hasTag) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Required duty tag is not active.");
            }
        }

        if (isMutationAction(annotation.action()) && periodLockRepository.existsByModuleAndLockedTrue(annotation.module())) {
            throw new ResponseStatusException(
                    HttpStatus.LOCKED,
                    "Module " + annotation.module() + " is locked for the current academic period."
            );
        }

        return true;
    }

    private boolean isMutationAction(PermissionAction action) {
        return action == PermissionAction.CREATE
                || action == PermissionAction.EDIT
                || action == PermissionAction.UPLOAD
                || action == PermissionAction.DELETE
                || action == PermissionAction.APPROVE;
    }
}
