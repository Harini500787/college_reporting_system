package com.college.campusadmin.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for public staff registration (subject to administrator approval).
 */
public record StaffRegisterRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String name,

        @NotBlank(message = "Official email is required")
        @Email(message = "Enter a valid official email")
        String email,

        @NotBlank(message = "Staff ID is required")
        @Size(min = 2, max = 50, message = "Staff ID must be between 2 and 50 characters")
        String staffId,

        @NotBlank(message = "Department is required")
        @Size(max = 100, message = "Department must be at most 100 characters")
        String department,

        @NotBlank(message = "Designation is required")
        @Size(max = 100, message = "Designation must be at most 100 characters")
        String designation,

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must contain at least 8 characters")
        String password
) {}
