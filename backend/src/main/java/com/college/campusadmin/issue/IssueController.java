package com.college.campusadmin.issue;

import com.college.campusadmin.history.IssueHistory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/issues")
public class IssueController {

    public record CreateIssueRequest(
            String title,
            String description,
            String location,
            Issue.Priority priority,
            Long categoryId,
            Long reportedByUserId
    ) {}

    public record AssignIssueRequest(
            Long staffUserId,
            Long adminUserId,
            String note
    ) {}

    public record UpdateStatusRequest(
            Issue.Status status,
            Long actorUserId,
            String remarks
    ) {}

    private final IssueService issueService;

    public IssueController(IssueService issueService) {
        this.issueService = issueService;
    }

    @PostMapping
    public ResponseEntity<Issue> create(@RequestBody CreateIssueRequest req) {
        Issue created = issueService.createIssue(
                req.title(), req.description(), req.location(),
                req.priority(), req.categoryId(), req.reportedByUserId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<Issue> list(
            @RequestParam(required = false) Issue.Status status,
            @RequestParam(required = false) Long reporterId) {
        return issueService.listIssues(status, reporterId);
    }

    @PostMapping("/{id}/assign")
    public Issue assign(@PathVariable Long id, @RequestBody AssignIssueRequest req) {
        return issueService.assignIssue(id, req.staffUserId(), req.adminUserId(), req.note());
    }

    @PatchMapping("/{id}/status")
    public Issue updateStatus(@PathVariable Long id, @RequestBody UpdateStatusRequest req) {
        return issueService.updateStatus(id, req.status(), req.actorUserId(), req.remarks());
    }

    @GetMapping("/{id}/history")
    public List<IssueHistory> history(@PathVariable Long id) {
        return issueService.getHistory(id);
    }
}