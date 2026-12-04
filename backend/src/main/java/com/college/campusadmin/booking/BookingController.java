package com.college.campusadmin.booking;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    public record CreateBookingRequest(
            String eventTitle,
            Long venueId,
            Long equipmentId,
            Integer quantity,
            Long bookedByUserId,
            LocalDateTime startTime,
            LocalDateTime endTime
    ) {}

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<Booking> create(@RequestBody CreateBookingRequest req) {
        Booking created = bookingService.createBooking(
                req.eventTitle(), req.venueId(), req.equipmentId(),
                req.quantity(), req.bookedByUserId(), req.startTime(), req.endTime()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<Booking> list() {
        return bookingService.listBookings();
    }

    @PatchMapping("/{id}/cancel")
    public Booking cancel(@PathVariable Long id) {
        return bookingService.cancelBooking(id);
    }
}