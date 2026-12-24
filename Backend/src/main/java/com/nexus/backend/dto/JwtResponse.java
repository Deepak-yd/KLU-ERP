package com.nexus.backend.dto;

import com.nexus.backend.model.Role;
import com.nexus.backend.model.User;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class JwtResponse {
    private String token;
    private AuthenticatedUser user;

    public record AuthenticatedUser(
            Long id,
            String username,
            String name,
            String email,
            Role role,
            String department,
            Long packageId,
            String packageCode,
            String packageName
    ) {
        public static AuthenticatedUser from(User user) {
            return new AuthenticatedUser(
                    user.getId(),
                    user.getUsername(),
                    user.getName(),
                    user.getEmail(),
                    user.getRole(),
                    user.getDepartment(),
                    user.getAccessPackage() == null ? null : user.getAccessPackage().getId(),
                    user.getAccessPackage() == null ? null : user.getAccessPackage().getCode(),
                    user.getAccessPackage() == null ? null : user.getAccessPackage().getName()
            );
        }
    }
}
