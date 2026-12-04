package com.college.campusadmin.timetable;

import com.college.campusadmin.notification.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Service
public class TimetableService {

    private final TimetableRepository timetableRepository;
    private final NotificationService notificationService;

    public TimetableService(TimetableRepository timetableRepository, NotificationService notificationService) {
        this.timetableRepository = timetableRepository;
        this.notificationService = notificationService;
    }

    public Timetable createEntry(String sectionName, String subjectName, DayOfWeek dayOfWeek,
                               LocalTime startTime, LocalTime endTime, String roomNumber) {
        Timetable entry = new Timetable();
        entry.setSectionName(sectionName);
        entry.setSubjectName(subjectName);
        entry.setDayOfWeek(dayOfWeek);
        entry.setStartTime(startTime);
        entry.setEndTime(endTime);
        entry.setRoomNumber(roomNumber);
        return timetableRepository.save(entry);
    }

    public List<Timetable> listEntries(String section) {
        if (section != null && !section.isBlank()) {
            return timetableRepository.findBySectionNameIgnoreCaseOrderByDayOfWeekAscStartTimeAsc(section);
        }
        return timetableRepository.findAllByOrderByDayOfWeekAscStartTimeAsc();
    }

    @Transactional
    public Timetable updateRoom(Long id, String newRoomNumber) {
        Timetable entry = timetableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Timetable entry not found"));
        String oldRoom = entry.getRoomNumber();
        entry.setRoomNumber(newRoomNumber);
        Timetable saved = timetableRepository.save(entry);

        String alertMsg = String.format(
                "Room change for %s (%s on %s %s): %s -> %s",
                saved.getSubjectName(), saved.getSectionName(), saved.getDayOfWeek(),
                saved.getStartTime(), oldRoom, newRoomNumber
        );
        notificationService.createNotification(saved.getSectionName(), alertMsg);
        return saved;
    }
}