package com.college.campusadmin.issue;

import java.util.List;

/**
 * Role-scoped dashboard statistics, analytics breakdowns, and campus counts.
 */
public record IssueStatsResponse(
        long totalComplaints,
        long openComplaints,
        long assignedComplaints,
        long pendingComplaints,
        long inProgressComplaints,
        long resolvedComplaints,
        long rejectedComplaints,
        Long totalStudents,
        Long totalStaff,
        List<CategoryCount> categoryStats,
        List<MonthlyCount> monthlyTrends,
        List<StaffWorkloadItem> staffWorkload,
        Long totalBookings,
        Long pendingBookings,
        Long approvedBookings
) {
    public record CategoryCount(String categoryName, long count) {}

    public record MonthlyCount(String month, long count) {}

    public record StaffWorkloadItem(
            Long userId,
            String name,
            String staffId,
            String department,
            long assignedCount,
            long pendingCount,
            long inProgressCount,
            long resolvedCount
    ) {}
}
