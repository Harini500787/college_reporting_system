package com.college.campusadmin.booking;

import java.time.Instant;
import java.time.LocalDateTime;

/**
 * Flat DTO representing a venue/equipment booking request.
 */
public record BookingResponse(
        Long id,
        String eventTitle,
        Long venueId,
        String venueName,
        String venueBuilding,
        Integer venueCapacity,
        Long equipmentId,
        String equipmentName,
        Integer quantity,
        Long bookedByUserId,
        String bookedByName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        Booking.Status status,
        Instant createdAt
) {}
