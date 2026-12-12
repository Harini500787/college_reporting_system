package com.college.campusadmin.assignment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AssignmentRepository extends JpaRepository<IssueAssignment, Long> {
    List<IssueAssignment> findByIssueIdOrderByAssignedAtDesc(Long issueId);
    Optional<IssueAssignment> findFirstByIssueIdOrderByAssignedAtDesc(Long issueId);
    List<IssueAssignment> findByAssignedToUserIdOrderByAssignedAtDesc(Long assignedToUserId);
}
