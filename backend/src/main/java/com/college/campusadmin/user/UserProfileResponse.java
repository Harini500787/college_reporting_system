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
        String staffId,
        String adminId,
        String department,
        String designation,
        Integer year,
        String role,
        boolean active,
        String approvalStatus,
        String accountStatus,
        String approvedBy,
        LocalDateTime approvedAt,
        String rejectedBy,
        LocalDateTime rejectedAt,
        LocalDateTime createdAt
) {
    public static UserProfileResponse from(User user) {
        String roleName = user.getRole() != null ? user.getRole().getRoleName() : null;
        return new UserProfileResponse(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRegisterNumber(),
                user.getStaffId(),
                user.getAdminId(),
                user.getDepartment(),
                user.getDesignation(),
                user.getYear(),
                roleName,
                user.isActive(),
                user.getApprovalStatus(),
                user.getAccountStatus(),
                user.getApprovedBy(),
                user.getApprovedAt(),
                user.getRejectedBy(),
                user.getRejectedAt(),
                user.getCreatedAt()
        );
    }
}
