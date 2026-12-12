package com.college.campusadmin.auth;

/**
 * Response payload returned upon staff registration.
 */
public record StaffRegisterResponse(
        String message,
        Long userId,
        String name,
        String email,
        String staffId,
        String department,
        String designation,
        String role,
        String approvalStatus
) {}
