package com.college.campusadmin.notification;

import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class NotificationService {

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
}