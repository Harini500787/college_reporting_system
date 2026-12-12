package com.college.campusadmin.timetable;

import com.college.campusadmin.notification.Notification;
import com.college.campusadmin.notification.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/timetable")
public class TimetableController {

    public record CreateTimetableRequest(
            @NotBlank(message = "Section name is required")
            String sectionName,
            @NotBlank(message = "Subject name is required")
            String subjectName,
            @NotNull(message = "Day of week is required")
            DayOfWeek dayOfWeek,
            @NotNull(message = "Start time is required")
            LocalTime startTime,
            @NotNull(message = "End time is required")
            LocalTime endTime,
            @NotBlank(message = "Room number is required")
            String roomNumber
    ) {}

    public record UpdateRoomRequest(
            @NotBlank(message = "Room number is required")
            String roomNumber
    ) {}

    public record CreateNotificationRequest(
            @NotBlank(message = "Subject is required")
            @Size(min = 2, max = 100, message = "Subject must be between 2 and 100 characters")
            String subject,
            @NotBlank(message = "Day is required")
            String day,
            @NotBlank(message = "Previous room is required")
            String oldRoom,
            @NotBlank(message = "New room is required")
            String newRoom,
            @NotBlank(message = "Updated time is required")
            String time,
            String targetSection
    ) {}

    private final TimetableService timetableService;
    private final NotificationService notificationService;

    public TimetableController(TimetableService timetableService, NotificationService notificationService) {
        this.timetableService = timetableService;
        this.notificationService = notificationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Timetable> create(@Valid @RequestBody CreateTimetableRequest req) {
        Timetable created = timetableService.createEntry(
                req.sectionName(), req.subjectName(), req.dayOfWeek(),
                req.startTime(), req.endTime(), req.roomNumber()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<Timetable> list(@RequestParam(required = false) String section) {
        return timetableService.listEntries(section);
    }

    @PatchMapping("/{id}/room")
    @PreAuthorize("hasRole('ADMIN')")
    public Timetable updateRoom(@PathVariable Long id, @Valid @RequestBody UpdateRoomRequest req) {
        return timetableService.updateRoom(id, req.roomNumber());
    }

    @GetMapping("/notifications")
    public List<Notification> notifications(@RequestParam(required = false) String section) {
        return notificationService.listClassroomNotifications(section);
    }

    @PostMapping("/notifications")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Notification> createNotification(@Valid @RequestBody CreateNotificationRequest req) {
        String oldRoom = req.oldRoom().trim();
        String newRoom = req.newRoom().trim();
        if (oldRoom.equalsIgnoreCase(newRoom)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Previous and new classrooms cannot be the same");
        }
        String section = (req.targetSection() != null && !req.targetSection().isBlank())
                ? req.targetSection().trim()
                : "ALL";
        String msg = String.format(
                "%s (%s at %s): %s -> %s",
                req.subject().trim(), req.day().trim(), req.time().trim(), oldRoom, newRoom
        );
        Notification saved = notificationService.createNotification(section, msg);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
