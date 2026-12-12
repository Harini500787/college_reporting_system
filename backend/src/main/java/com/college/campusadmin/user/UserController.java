package com.college.campusadmin.user;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * REST endpoints for viewing/updating the current user's profile, changing passwords,
 * and admin listing/management of users and staff.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    public record StaffApprovalRequest(
            @NotBlank(message = "Approval status is required")
            String approvalStatus
    ) {}

    public record StaffStatusRequest(
            @NotNull(message = "Active flag is required")
            Boolean active
    ) {}

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile(Authentication authentication) {
        return ResponseEntity.ok(userService.getProfile(authentication.getName()));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateProfile(authentication.getName(), request));
    }

    @PutMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserProfileResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserProfileResponse>> getStaffUsers() {
        return ResponseEntity.ok(userService.getStaffUsers());
    }

    @PostMapping("/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> createStaff(
            @Valid @RequestBody CreateStaffRequest request,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.createStaff(request, authentication.getName()));
    }

    @PatchMapping("/staff/{id}/approval")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> updateStaffApproval(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody StaffApprovalRequest request) {
        return ResponseEntity.ok(userService.updateStaffApproval(
                id, request.approvalStatus(), authentication.getName()));
    }

    @PatchMapping("/staff/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserProfileResponse> updateStaffActiveStatus(
            @PathVariable Long id,
            @Valid @RequestBody StaffStatusRequest request) {
        return ResponseEntity.ok(userService.updateStaffActiveStatus(id, request.active()));
    }
}
