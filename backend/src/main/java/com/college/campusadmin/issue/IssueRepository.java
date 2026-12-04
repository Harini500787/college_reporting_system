package com.college.campusadmin.issue;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface IssueRepository extends JpaRepository<Issue, Long> {
    List<Issue> findByStatusOrderByCreatedAtDesc(Issue.Status status);
    List<Issue> findByReportedByUserIdOrderByCreatedAtDesc(Long reportedByUserId);
    List<Issue> findAllByOrderByCreatedAtDesc();
}