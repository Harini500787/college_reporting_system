package com.college.campusadmin.auth;

/**
 * Response payload returned upon successful user login.
 */
public record LoginResponse(
        String message,
        String token,
        Long userId,
        String name,
        String email,
        String role
) {}
