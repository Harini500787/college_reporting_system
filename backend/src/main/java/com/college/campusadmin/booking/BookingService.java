package com.college.campusadmin.booking;

import com.college.campusadmin.equipment.Equipment;
import com.college.campusadmin.equipment.EquipmentRepository;
import com.college.campusadmin.role.Role;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;
import com.college.campusadmin.user.UserService;
import com.college.campusadmin.venue.Venue;
import com.college.campusadmin.venue.VenueRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final VenueRepository venueRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final UserService userService;

    public BookingService(
            BookingRepository bookingRepository,
            VenueRepository venueRepository,
            EquipmentRepository equipmentRepository,
            UserRepository userRepository,
            UserService userService) {
        this.bookingRepository = bookingRepository;
        this.venueRepository = venueRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @Transactional
    public BookingResponse createBooking(
            String eventTitle,
            Long venueId,
            Long equipmentId,
            Integer quantity,
            String actorEmail,
            LocalDateTime startTime,
            LocalDateTime endTime) {

        User requester = userService.findByEmailOrThrow(actorEmail);

        if (startTime == null || endTime == null || !endTime.isAfter(startTime)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (startTime.isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking start time must be in the future");
        }
        if (venueId == null && equipmentId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least a venue or equipment");
        }

        int reqQty = (quantity != null && quantity > 0) ? quantity : 1;
        Booking booking = new Booking();
        booking.setEventTitle(eventTitle.trim());
        booking.setQuantity(reqQty);
        booking.setBookedByUserId(requester.getUserId());
        booking.setStartTime(startTime);
        booking.setEndTime(endTime);
        booking.setStatus(Booking.Status.PENDING);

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

        Booking saved = bookingRepository.save(booking);
        return toResponse(saved, loadUsersMap());
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listBookings() {
        Map<Long, User> users = loadUsersMap();
        return bookingRepository.findAllByOrderByStartTimeAsc().stream()
                .map(b -> toResponse(b, users))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listMyBookings(String actorEmail) {
        User requester = userService.findByEmailOrThrow(actorEmail);
        Map<Long, User> users = loadUsersMap();
        return bookingRepository.findByBookedByUserIdOrderByStartTimeAsc(requester.getUserId()).stream()
                .map(b -> toResponse(b, users))
                .toList();
    }

    @Transactional
    public BookingResponse updateBookingStatus(Long id, Booking.Status status) {
        if (status != Booking.Status.APPROVED && status != Booking.Status.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Admin can only set APPROVED or REJECTED");
        }
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (booking.getStatus() != Booking.Status.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Only pending bookings can be approved or rejected");
        }
        booking.setStatus(status);
        Booking saved = bookingRepository.save(booking);
        return toResponse(saved, loadUsersMap());
    }

    @Transactional
    public BookingResponse cancelBooking(Long id, String actorEmail) {
        User actor = userService.findByEmailOrThrow(actorEmail);
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        boolean isAdmin = actor.getRole() != null && Role.ADMIN.equals(actor.getRole().getRoleName());
        if (!isAdmin && !Objects.equals(booking.getBookedByUserId(), actor.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own bookings");
        }
        if (booking.getStatus() == Booking.Status.CANCELLED || booking.getStatus() == Booking.Status.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Booking cannot be cancelled");
        }

        booking.setStatus(Booking.Status.CANCELLED);
        Booking saved = bookingRepository.save(booking);
        return toResponse(saved, loadUsersMap());
    }

    private Map<Long, User> loadUsersMap() {
        return userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity(), (a, b) -> a));
    }

    private BookingResponse toResponse(Booking b, Map<Long, User> users) {
        User user = b.getBookedByUserId() != null ? users.get(b.getBookedByUserId()) : null;
        return new BookingResponse(
                b.getId(),
                b.getEventTitle(),
                b.getVenue() != null ? b.getVenue().getId() : null,
                b.getVenue() != null ? b.getVenue().getName() : null,
                b.getVenue() != null ? b.getVenue().getBuilding() : null,
                b.getVenue() != null ? b.getVenue().getCapacity() : null,
                b.getEquipment() != null ? b.getEquipment().getId() : null,
                b.getEquipment() != null ? b.getEquipment().getName() : null,
                b.getQuantity(),
                b.getBookedByUserId(),
                user != null ? user.getName() : null,
                b.getStartTime(),
                b.getEndTime(),
                b.getStatus(),
                b.getCreatedAt()
        );
    }
}
