package com.college.campusadmin.issue;

import java.time.Instant;

/**
 * Safe DTO representing a single status transition in an issue's audit trail.
 */
public record IssueHistoryResponse(
        Long id,
        Long issueId,
        Issue.Status previousStatus,
        Issue.Status newStatus,
        Long changedByUserId,
        String changedByName,
        String remarks,
        Instant changedAt
) {}
