package com.college.campusadmin.notification;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByTargetSectionIgnoreCaseOrderByCreatedAtDesc(String targetSection);
    List<Notification> findAllByOrderByCreatedAtDesc();
}