package com.college.campusadmin.user;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for updating the authenticated user's profile.
 */
public record UpdateProfileRequest(

        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String name,

        @NotBlank(message = "Department is required")
        @Size(max = 100, message = "Department must be at most 100 characters")
        String department,

        @Min(value = 1, message = "Year must be between 1 and 6")
        @Max(value = 6, message = "Year must be between 1 and 6")
        Integer year,

        @Size(max = 100, message = "Designation must be at most 100 characters")
        String designation
) {
    public UpdateProfileRequest(String name, String department, Integer year) {
        this(name, department, year, null);
    }
}
