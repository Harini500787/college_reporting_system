package com.college.campusadmin.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TimetableRepository extends JpaRepository<Timetable, Long> {
    List<Timetable> findBySectionNameIgnoreCaseOrderByDayOfWeekAscStartTimeAsc(String sectionName);
    List<Timetable> findAllByOrderByDayOfWeekAscStartTimeAsc();
}