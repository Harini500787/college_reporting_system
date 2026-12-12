package com.college.campusadmin.auth;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for Student, Staff, or Admin authentication.
 * Admin login accepts either email or configured Admin ID/username in the {@code email} field.
 */
public record LoginRequest(

        @NotBlank(message = "Email or Admin identifier is required")
        String email,

        @NotBlank(message = "Password is required")
        String password,

        String portal

) {
    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
