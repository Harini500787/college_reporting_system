package com.college.campusadmin.notification;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByTargetSectionIgnoreCaseOrderByCreatedAtDesc(String targetSection);
    List<Notification> findByTargetSectionNotIgnoreCaseOrderByCreatedAtDesc(String excludedSection);
    List<Notification> findAllByOrderByCreatedAtDesc();
}
