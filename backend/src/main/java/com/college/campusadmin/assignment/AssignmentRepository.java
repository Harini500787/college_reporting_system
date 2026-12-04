package com.college.campusadmin.assignment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<IssueAssignment, Long> {
    List<IssueAssignment> findByIssueIdOrderByAssignedAtDesc(Long issueId);
}