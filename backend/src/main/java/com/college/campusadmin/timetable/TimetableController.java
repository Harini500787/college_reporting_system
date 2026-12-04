package com.college.campusadmin.timetable;

import com.college.campusadmin.notification.Notification;
import com.college.campusadmin.notification.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/timetable")
public class TimetableController {

    public record CreateTimetableRequest(
            String sectionName,
            String subjectName,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            String roomNumber
    ) {}

    public record UpdateRoomRequest(String roomNumber) {}

    private final TimetableService timetableService;
    private final NotificationService notificationService;

    public TimetableController(TimetableService timetableService, NotificationService notificationService) {
        this.timetableService = timetableService;
        this.notificationService = notificationService;
    }

    @PostMapping
    public ResponseEntity<Timetable> create(@RequestBody CreateTimetableRequest req) {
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
    public Timetable updateRoom(@PathVariable Long id, @RequestBody UpdateRoomRequest req) {
        return timetableService.updateRoom(id, req.roomNumber());
    }

    @GetMapping("/notifications")
    public List<Notification> notifications(@RequestParam(required = false) String section) {
        return notificationService.listNotifications(section);
    }
}