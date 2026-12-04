package com.college.campusadmin.issue;

import com.college.campusadmin.assignment.AssignmentRepository;
import com.college.campusadmin.assignment.IssueAssignment;
import com.college.campusadmin.category.Category;
import com.college.campusadmin.category.CategoryRepository;
import com.college.campusadmin.history.IssueHistory;
import com.college.campusadmin.history.IssueHistoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class IssueService {

    private final IssueRepository issueRepository;
    private final CategoryRepository categoryRepository;
    private final AssignmentRepository assignmentRepository;
    private final IssueHistoryRepository historyRepository;

    public IssueService(
            IssueRepository issueRepository,
            CategoryRepository categoryRepository,
            AssignmentRepository assignmentRepository,
            IssueHistoryRepository historyRepository) {
        this.issueRepository = issueRepository;
        this.categoryRepository = categoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional
    public Issue createIssue(String title, String description, String location,
                             Issue.Priority priority, Long categoryId, Long reportedByUserId) {
        Issue issue = new Issue();
        issue.setTitle(title);
        issue.setDescription(description);
        issue.setLocation(location);
        issue.setPriority(priority != null ? priority : Issue.Priority.MEDIUM);
        issue.setStatus(Issue.Status.OPEN);
        issue.setReportedByUserId(reportedByUserId);

        if (categoryId != null) {
            Category category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Category not found: " + categoryId));
            issue.setCategory(category);
        }

        Issue saved = issueRepository.save(issue);
        recordHistory(saved, null, Issue.Status.OPEN, reportedByUserId, "Issue submitted");
        return saved;
    }

    public List<Issue> listIssues(Issue.Status status, Long reporterId) {
        if (reporterId != null) {
            return issueRepository.findByReportedByUserIdOrderByCreatedAtDesc(reporterId);
        }
        if (status != null) {
            return issueRepository.findByStatusOrderByCreatedAtDesc(status);
        }
        return issueRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Issue assignIssue(Long issueId, Long staffUserId, Long adminUserId, String note) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Issue not found: " + issueId));

        IssueAssignment assignment = new IssueAssignment();
        assignment.setIssue(issue);
        assignment.setAssignedToUserId(staffUserId);
        assignment.setAssignedByUserId(adminUserId);
        assignment.setNote(note);
        assignmentRepository.save(assignment);

        Issue.Status prev = issue.getStatus();
        issue.setStatus(Issue.Status.ASSIGNED);
        Issue saved = issueRepository.save(issue);
        recordHistory(saved, prev, Issue.Status.ASSIGNED, adminUserId,
                note != null ? note : "Assigned to staff #" + staffUserId);
        return saved;
    }

    @Transactional
    public Issue updateStatus(Long issueId, Issue.Status newStatus, Long actorUserId, String remarks) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Issue not found: " + issueId));
        Issue.Status prev = issue.getStatus();
        issue.setStatus(newStatus);
        Issue saved = issueRepository.save(issue);
        recordHistory(saved, prev, newStatus, actorUserId, remarks);
        return saved;
    }

    public List<IssueHistory> getHistory(Long issueId) {
        return historyRepository.findByIssueIdOrderByChangedAtDesc(issueId);
    }

    private void recordHistory(Issue issue, Issue.Status prev, Issue.Status next,
                               Long actorId, String remarks) {
        IssueHistory history = new IssueHistory();
        history.setIssue(issue);
        history.setPreviousStatus(prev);
        history.setNewStatus(next);
        history.setChangedByUserId(actorId);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }
}