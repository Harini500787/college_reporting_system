
package com.college.campusadmin.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for student registration.
 */
public record RegisterRequest(

        @NotBlank(message = "Student ID is required")
        String registerNumber,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must contain at least 8 characters")
        String password,

        @NotBlank(message = "Please confirm your password")
        String confirmPassword

) {}
