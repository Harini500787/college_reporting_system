package com.college.campusadmin.booking;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    public record CreateBookingRequest(
            @NotBlank(message = "Event title is required")
            @Size(min = 3, max = 150, message = "Event title must be between 3 and 150 characters")
            String eventTitle,

            Long venueId,
            Long equipmentId,
            Integer quantity,

            @NotNull(message = "Start time is required")
            LocalDateTime startTime,

            @NotNull(message = "End time is required")
            LocalDateTime endTime
    ) {}

    public record UpdateBookingStatusRequest(
            @NotNull(message = "Status is required")
            Booking.Status status
    ) {}

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> create(
            Authentication authentication,
            @Valid @RequestBody CreateBookingRequest req) {
        BookingResponse created = bookingService.createBooking(
                req.eventTitle(),
                req.venueId(),
                req.equipmentId(),
                req.quantity(),
                authentication.getName(),
                req.startTime(),
                req.endTime()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<BookingResponse> list() {
        return bookingService.listBookings();
    }

    @GetMapping("/my")
    public List<BookingResponse> listMine(Authentication authentication) {
        return bookingService.listMyBookings(authentication.getName());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public BookingResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBookingStatusRequest req) {
        return bookingService.updateBookingStatus(id, req.status());
    }

    @PatchMapping("/{id}/cancel")
    public BookingResponse cancel(
            Authentication authentication,
            @PathVariable Long id) {
        return bookingService.cancelBooking(id, authentication.getName());
    }
}
