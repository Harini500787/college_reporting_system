package com.college.campusadmin.history;

import com.college.campusadmin.issue.Issue;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "issue_history")
public class IssueHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "issue_id", nullable = false)
    private Issue issue;

    @Enumerated(EnumType.STRING)
    private Issue.Status previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Issue.Status newStatus;

    @Column(name = "changed_by_user_id")
    private Long changedByUserId;

    @Column(length = 400)
    private String remarks;

    @Column(nullable = false, updatable = false)
    private Instant changedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Issue getIssue() { return issue; }
    public void setIssue(Issue issue) { this.issue = issue; }

    public Issue.Status getPreviousStatus() { return previousStatus; }
    public void setPreviousStatus(Issue.Status previousStatus) { this.previousStatus = previousStatus; }

    public Issue.Status getNewStatus() { return newStatus; }
    public void setNewStatus(Issue.Status newStatus) { this.newStatus = newStatus; }

    public Long getChangedByUserId() { return changedByUserId; }
    public void setChangedByUserId(Long changedByUserId) { this.changedByUserId = changedByUserId; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }

    public Instant getChangedAt() { return changedAt; }
}