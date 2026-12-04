package com.college.campusadmin.user;

import java.time.LocalDateTime;

/**
 * Safe public projection of a {@link User} entity returned by API endpoints.
 */
public record UserProfileResponse(
        Long userId,
        String name,
        String email,
        String registerNumber,
        String department,
        Integer year,
        String role,
        LocalDateTime createdAt
) {
    public static UserProfileResponse from(User user) {
        String roleName = user.getRole() != null ? user.getRole().getRoleName() : null;
        return new UserProfileResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRegisterNumber(),
                user.getDepartment(),
                user.getYear(),
                roleName,
                user.getCreatedAt()
        );
    }
}
