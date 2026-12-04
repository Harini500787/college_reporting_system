package com.college.campusadmin.auth;

/**
 * Response payload returned upon successful student registration.
 */
public record RegisterResponse(
        String message,
        Long userId,
        String name,
        String email,
        String registerNumber,
        String department,
        Integer year,
        String role
) {}
