package com.college.campusadmin.user;

/**
 * Real-time database counts for Admin Staff Registration Request review.
 */
public record StaffRequestSummaryResponse(
        long pendingCount,
        long approvedCount,
        long rejectedCount,
        long activeCount,
        long suspendedCount,
        long totalStaffCount
) {}
