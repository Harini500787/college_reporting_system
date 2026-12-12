package com.college.campusadmin.notification;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    public static final String ADMIN_STAFF_REQUESTS_SECTION = "ADMIN_STAFF_REQUESTS";

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public Notification createNotification(String targetSection, String message) {
        Notification notification = new Notification();
        notification.setTargetSection(targetSection);
        notification.setMessage(message);
        return notificationRepository.save(notification);
    }

    public List<Notification> listNotifications(String section) {
        if (section != null && !section.isBlank()) {
            return notificationRepository.findByTargetSectionIgnoreCaseOrderByCreatedAtDesc(section);
        }
        return notificationRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<Notification> listClassroomNotifications(String section) {
        if (section != null && !section.isBlank()) {
            if (ADMIN_STAFF_REQUESTS_SECTION.equalsIgnoreCase(section.trim())) {
                return List.of();
            }
            return notificationRepository.findByTargetSectionIgnoreCaseOrderByCreatedAtDesc(section);
        }
        return notificationRepository.findByTargetSectionNotIgnoreCaseOrderByCreatedAtDesc(ADMIN_STAFF_REQUESTS_SECTION);
    }
}
