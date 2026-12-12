package com.college.campusadmin.issue;

import java.time.Instant;

/**
 * Flat DTO representing a campus issue with reporter, category, assignment, and latest remarks.
 */
public record IssueResponse(
        Long id,
        String title,
        String description,
        String location,
        Issue.Priority priority,
        Issue.Status status,
        Long categoryId,
        String categoryName,
        Long reportedByUserId,
        String reportedByName,
        String reportedByEmail,
        Long assignedStaffId,
        String assignedStaffName,
        String latestRemarks,
        Instant createdAt,
        Instant updatedAt
) {}
