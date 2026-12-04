package com.college.campusadmin.booking;

import com.college.campusadmin.equipment.Equipment;
import com.college.campusadmin.equipment.EquipmentRepository;
import com.college.campusadmin.venue.Venue;
import com.college.campusadmin.venue.VenueRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final VenueRepository venueRepository;
    private final EquipmentRepository equipmentRepository;

    public BookingService(
            BookingRepository bookingRepository,
            VenueRepository venueRepository,
            EquipmentRepository equipmentRepository) {
        this.bookingRepository = bookingRepository;
        this.venueRepository = venueRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional
    public Booking createBooking(String eventTitle, Long venueId, Long equipmentId,
                                 Integer quantity, Long bookedByUserId,
                                 LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime == null || endTime == null || !endTime.isAfter(startTime)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "endTime must be after startTime");
        }
        if (venueId == null && equipmentId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least a venue or equipment");
        }

        int reqQty = (quantity != null && quantity > 0) ? quantity : 1;
        Booking booking = new Booking();
        booking.setEventTitle(eventTitle);
        booking.setQuantity(reqQty);
        booking.setBookedByUserId(bookedByUserId);
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setStatus(Booking.Status.APPROVED);

        if (venueId != null) {
            Venue venue = venueRepository.findById(venueId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Venue not found"));
            if (!bookingRepository.findOverlappingVenueBookings(venueId, startTime, endTime).isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Venue is already booked for the selected time slot");
            }
            booking.setVenue(venue);
        }

        if (equipmentId != null) {
            Equipment equipment = equipmentRepository.findById(equipmentId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Equipment not found"));
            int reservedQty = bookingRepository.findOverlappingEquipmentBookings(equipmentId, startTime, endTime)
                    .stream()
                    .mapToInt(Booking::getQuantity)
                    .sum();
            if (reservedQty + reqQty > equipment.getTotalQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Insufficient equipment available for the selected time slot");
            }
            booking.setEquipment(equipment);
        }

        return bookingRepository.save(booking);
    }

    public List<Booking> listBookings() {
        return bookingRepository.findAllByOrderByStartTimeAsc();
    }

    @Transactional
    public Booking cancelBooking(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        booking.setStatus(Booking.Status.CANCELLED);
        return bookingRepository.save(booking);
    }
}