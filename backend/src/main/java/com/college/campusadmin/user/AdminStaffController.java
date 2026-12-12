package com.college.campusadmin.user;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.college.campusadmin.notification.Notification;
import com.college.campusadmin.notification.NotificationService;

/**
 * Admin-only endpoints for reviewing, approving, and rejecting Staff registration requests.
 */
@RestController
@RequestMapping("/api/admin/staff-requests")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStaffController {

    private final UserService userService;
    private final NotificationService notificationService;

    public AdminStaffController(UserService userService, NotificationService notificationService) {
        this.userService = userService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<List<UserProfileResponse>> listRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(userService.getStaffRequests(status, search));
    }

    @GetMapping("/summary")
    public ResponseEntity<StaffRequestSummaryResponse> getSummary() {
        return ResponseEntity.ok(userService.getStaffRequestSummary());
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<Notification>> getStaffRequestNotifications() {
        return ResponseEntity.ok(notificationService.listNotifications("ADMIN_STAFF_REQUESTS"));
    }

    @PatchMapping("/{id}/approve")
    public ResponseEntity<UserProfileResponse> approveRequest(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(userService.approveStaffRequest(id, authentication.getName()));
    }

    @PatchMapping("/{id}/reject")
    public ResponseEntity<UserProfileResponse> rejectRequest(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(userService.rejectStaffRequest(id, authentication.getName()));
    }
}
