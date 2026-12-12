package com.college.campusadmin.issue;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/issues")
public class IssueController {

    public record CreateIssueRequest(
            @NotBlank(message = "Complaint title is required")
            @Size(min = 5, max = 150, message = "Title must be between 5 and 150 characters")
            String title,

            @NotBlank(message = "Description is required")
            @Size(min = 15, message = "Description must contain at least 15 characters")
            String description,

            @NotBlank(message = "Location is required")
            @Size(max = 120, message = "Location must be at most 120 characters")
            String location,

            @NotNull(message = "Priority is required")
            Issue.Priority priority,

            @NotNull(message = "Category is required")
            Long categoryId
    ) {}

    public record AssignIssueRequest(
            @NotNull(message = "Staff member is required")
            Long staffUserId,

            @Size(max = 300, message = "Note must be at most 300 characters")
            String note
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Status is required")
            Issue.Status status,

            @Size(max = 400, message = "Remarks must be at most 400 characters")
            String remarks
    ) {}

    public record UpdatePriorityRequest(
            @NotNull(message = "Priority is required")
            Issue.Priority priority,

            @Size(max = 300, message = "Remarks must be at most 300 characters")
            String remarks
    ) {}

    private final IssueService issueService;

    public IssueController(IssueService issueService) {
        this.issueService = issueService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('STUDENT','ADMIN')")
    public ResponseEntity<IssueResponse> create(
            Authentication authentication,
            @Valid @RequestBody CreateIssueRequest req) {
        IssueResponse created = issueService.createIssue(
                req.title(),
                req.description(),
                req.location(),
                req.priority(),
                req.categoryId(),
                authentication.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public List<IssueResponse> list(
            Authentication authentication,
            @RequestParam(required = false) Issue.Status status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long reporterId,
            @RequestParam(required = false) String search) {
        return issueService.listIssues(authentication.getName(), status, categoryId, reporterId, search);
    }

    @GetMapping("/stats")
    public IssueStatsResponse stats(Authentication authentication) {
        return issueService.getStats(authentication.getName());
    }

    @GetMapping("/{id}")
    public IssueResponse getById(
            Authentication authentication,
            @PathVariable Long id) {
        return issueService.getIssueById(id, authentication.getName());
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public IssueResponse assign(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody AssignIssueRequest req) {
        return issueService.assignIssue(id, req.staffUserId(), authentication.getName(), req.note());
    }

    @PatchMapping("/{id}/priority")
    @PreAuthorize("hasRole('ADMIN')")
    public IssueResponse updatePriority(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdatePriorityRequest req) {
        return issueService.updatePriority(id, req.priority(), authentication.getName(), req.remarks());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','STAFF')")
    public IssueResponse updateStatus(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest req) {
        return issueService.updateStatus(id, req.status(), authentication.getName(), req.remarks());
    }

    @GetMapping("/{id}/history")
    public List<IssueHistoryResponse> history(
            Authentication authentication,
            @PathVariable Long id) {
        return issueService.getHistory(id, authentication.getName());
    }
}
