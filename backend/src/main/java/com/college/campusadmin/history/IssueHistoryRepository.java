package com.college.campusadmin.history;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface IssueHistoryRepository extends JpaRepository<IssueHistory, Long> {
    List<IssueHistory> findByIssueIdOrderByChangedAtDesc(Long issueId);
    Optional<IssueHistory> findFirstByIssueIdOrderByChangedAtDesc(Long issueId);
}
