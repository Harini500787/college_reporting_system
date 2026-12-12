package com.college.campusadmin.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Admin request payload for provisioning an immediately approved staff account.
 */
public record CreateStaffRequest(

        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must contain at least 8 characters")
        String password,

        @NotBlank(message = "Department is required")
        @Size(max = 100, message = "Department must be at most 100 characters")
        String department,

        @Size(max = 50, message = "Staff ID must be at most 50 characters")
        String staffId,

        @Size(max = 100, message = "Designation must be at most 100 characters")
        String designation
) {
    public CreateStaffRequest(String name, String email, String password, String department) {
        this(name, email, password, department, null, null);
    }
}
