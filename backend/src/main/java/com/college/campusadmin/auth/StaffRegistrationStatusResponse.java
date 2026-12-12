package com.college.campusadmin.auth;

import java.time.LocalDateTime;

/**
 * Safe public projection of a Staff registration request's approval status.
 */
public record StaffRegistrationStatusResponse(
        String status,
        String message,
        String name,
        String email,
        String staffId,
        String department,
        String designation,
        LocalDateTime submittedAt,
        LocalDateTime approvedAt,
        LocalDateTime rejectedAt
) {}
