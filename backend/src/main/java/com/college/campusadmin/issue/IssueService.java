package com.college.campusadmin.issue;

import com.college.campusadmin.assignment.AssignmentRepository;
import com.college.campusadmin.assignment.IssueAssignment;
import com.college.campusadmin.booking.Booking;
import com.college.campusadmin.booking.BookingRepository;
import com.college.campusadmin.category.Category;
import com.college.campusadmin.category.CategoryRepository;
import com.college.campusadmin.history.IssueHistory;
import com.college.campusadmin.history.IssueHistoryRepository;
import com.college.campusadmin.role.Role;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;
import com.college.campusadmin.user.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class IssueService {

    private static final DateTimeFormatter MONTH_FMT =
            DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneId.systemDefault());

    private final IssueRepository issueRepository;
    private final CategoryRepository categoryRepository;
    private final AssignmentRepository assignmentRepository;
    private final IssueHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final BookingRepository bookingRepository;

    public IssueService(
            IssueRepository issueRepository,
            CategoryRepository categoryRepository,
            AssignmentRepository assignmentRepository,
            IssueHistoryRepository historyRepository,
            UserRepository userRepository,
            UserService userService,
            BookingRepository bookingRepository) {
        this.issueRepository = issueRepository;
        this.categoryRepository = categoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.userService = userService;
        this.bookingRepository = bookingRepository;
    }

    @Transactional
    public IssueResponse createIssue(
            String title,
            String description,
            String location,
            Issue.Priority priority,
            Long categoryId,
            String actorEmail) {

        User reporter = userService.findByEmailOrThrow(actorEmail);

        Issue issue = new Issue();
        issue.setTitle(title.trim());
        issue.setDescription(description.trim());
        issue.setLocation(location.trim());
        issue.setPriority(priority != null ? priority : Issue.Priority.MEDIUM);
        issue.setStatus(Issue.Status.OPEN);
        issue.setReportedByUserId(reporter.getUserId());

        if (categoryId != null) {
            Category category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Category not found: " + categoryId));
            issue.setCategory(category);
        }

        Issue saved = issueRepository.save(issue);
        recordHistory(saved, null, Issue.Status.OPEN, reporter.getUserId(), "Issue submitted");
        return toIssueResponse(saved, loadUsersMap());
    }

    @Transactional(readOnly = true)
    public List<IssueResponse> listIssues(
            String actorEmail,
            Issue.Status status,
            Long categoryId,
            Long reporterId,
            String search) {

        User actor = userService.findByEmailOrThrow(actorEmail);
        String role = actor.getRole().getRoleName();
        List<Issue> scopedIssues = getScopedIssues(actor);
        Map<Long, User> usersById = loadUsersMap();

        String normalizedSearch = search != null ? search.trim().toLowerCase() : "";

        return scopedIssues.stream()
                .filter(issue -> status == null || issue.getStatus() == status)
                .filter(issue -> categoryId == null || (issue.getCategory() != null && issue.getCategory().getId().equals(categoryId)))
                .filter(issue -> !Role.ADMIN.equals(role) || reporterId == null || Objects.equals(issue.getReportedByUserId(), reporterId))
                .filter(issue -> {
                    if (normalizedSearch.isEmpty()) {
                        return true;
                    }
                    String idStr = String.valueOf(issue.getId());
                    String title = issue.getTitle() != null ? issue.getTitle().toLowerCase() : "";
                    String desc = issue.getDescription() != null ? issue.getDescription().toLowerCase() : "";
                    String loc = issue.getLocation() != null ? issue.getLocation().toLowerCase() : "";
                    String cat = issue.getCategory() != null && issue.getCategory().getName() != null
                            ? issue.getCategory().getName().toLowerCase() : "";
                    return idStr.contains(normalizedSearch)
                            || title.contains(normalizedSearch)
                            || desc.contains(normalizedSearch)
                            || loc.contains(normalizedSearch)
                            || cat.contains(normalizedSearch);
                })
                .map(issue -> toIssueResponse(issue, usersById))
                .toList();
    }

    @Transactional(readOnly = true)
    public IssueResponse getIssueById(Long issueId, String actorEmail) {
        User actor = userService.findByEmailOrThrow(actorEmail);
        Issue issue = findIssueOrThrow(issueId);
        verifyCanAccessIssue(issue, actor);
        return toIssueResponse(issue, loadUsersMap());
    }

    @Transactional
    public IssueResponse assignIssue(Long issueId, Long staffUserId, String adminEmail, String note) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Issue issue = findIssueOrThrow(issueId);

        User staffUser = userRepository.findById(staffUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Staff member not found: " + staffUserId));
        if (staffUser.getRole() == null || !Role.STAFF.equals(staffUser.getRole().getRoleName())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selected user is not a staff member");
        }
        if (!staffUser.isActive() || !User.APPROVAL_APPROVED.equalsIgnoreCase(staffUser.getApprovalStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selected staff member is inactive or pending approval");
        }

        Optional<IssueAssignment> existing = assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issueId);
        boolean isReassignment = existing.isPresent();

        String trimmedNote = (note != null && !note.isBlank())
                ? note.trim()
                : (isReassignment ? "Reassigned to " : "Assigned to ") + staffUser.getName();

        IssueAssignment assignment = new IssueAssignment();
        assignment.setIssue(issue);
        assignment.setAssignedToUserId(staffUser.getUserId());
        assignment.setAssignedByUserId(admin.getUserId());
        assignment.setNote(trimmedNote);
        assignmentRepository.save(assignment);

        Issue.Status prev = issue.getStatus();
        if (prev == Issue.Status.OPEN || prev == Issue.Status.ASSIGNED) {
            issue.setStatus(Issue.Status.ASSIGNED);
        }
        Issue saved = issueRepository.save(issue);
        recordHistory(saved, prev, saved.getStatus(), admin.getUserId(), trimmedNote);
        return toIssueResponse(saved, loadUsersMap());
    }

    @Transactional
    public IssueResponse updatePriority(Long issueId, Issue.Priority newPriority, String adminEmail, String remarks) {
        User admin = userService.findByEmailOrThrow(adminEmail);
        Issue issue = findIssueOrThrow(issueId);
        Issue.Priority prevPriority = issue.getPriority();
        issue.setPriority(newPriority);
        Issue saved = issueRepository.save(issue);

        String note = (remarks != null && !remarks.isBlank())
                ? remarks.trim()
                : "Priority updated from " + prevPriority + " to " + newPriority;
        recordHistory(saved, saved.getStatus(), saved.getStatus(), admin.getUserId(), note);
        return toIssueResponse(saved, loadUsersMap());
    }

    @Transactional
    public IssueResponse updateStatus(Long issueId, Issue.Status newStatus, String actorEmail, String remarks) {
        User actor = userService.findByEmailOrThrow(actorEmail);
        String role = actor.getRole().getRoleName();

        if (!Role.ADMIN.equals(role) && !Role.STAFF.equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to update issue status");
        }

        Issue issue = findIssueOrThrow(issueId);

        if (Role.STAFF.equals(role)) {
            Optional<IssueAssignment> latestAssignment =
                    assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issueId);
            if (latestAssignment.isEmpty() || !Objects.equals(latestAssignment.get().getAssignedToUserId(), actor.getUserId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "You can only update complaints assigned to you");
            }
        }

        Issue.Status prev = issue.getStatus();
        issue.setStatus(newStatus);
        Issue saved = issueRepository.save(issue);

        String cleanRemarks = (remarks != null && !remarks.isBlank())
                ? remarks.trim()
                : "Status updated to " + newStatus.name().replace('_', ' ');
        recordHistory(saved, prev, newStatus, actor.getUserId(), cleanRemarks);
        return toIssueResponse(saved, loadUsersMap());
    }

    @Transactional(readOnly = true)
    public List<IssueHistoryResponse> getHistory(Long issueId, String actorEmail) {
        User actor = userService.findByEmailOrThrow(actorEmail);
        Issue issue = findIssueOrThrow(issueId);
        verifyCanAccessIssue(issue, actor);

        Map<Long, User> usersById = loadUsersMap();
        return historyRepository.findByIssueIdOrderByChangedAtDesc(issueId)
                .stream()
                .map(h -> {
                    User changedBy = h.getChangedByUserId() != null ? usersById.get(h.getChangedByUserId()) : null;
                    return new IssueHistoryResponse(
                            h.getId(),
                            issueId,
                            h.getPreviousStatus(),
                            h.getNewStatus(),
                            h.getChangedByUserId(),
                            changedBy != null ? changedBy.getName() : "System",
                            h.getRemarks(),
                            h.getChangedAt()
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public IssueStatsResponse getStats(String actorEmail) {
        User actor = userService.findByEmailOrThrow(actorEmail);
        String role = actor.getRole().getRoleName();
        List<Issue> scopedIssues = getScopedIssues(actor);

        long total = scopedIssues.size();
        long open = scopedIssues.stream().filter(i -> i.getStatus() == Issue.Status.OPEN).count();
        long assigned = scopedIssues.stream().filter(i -> i.getStatus() == Issue.Status.ASSIGNED).count();
        long inProgress = scopedIssues.stream().filter(i -> i.getStatus() == Issue.Status.IN_PROGRESS).count();
        long resolved = scopedIssues.stream().filter(i -> i.getStatus() == Issue.Status.RESOLVED).count();
        long rejected = scopedIssues.stream().filter(i -> i.getStatus() == Issue.Status.REJECTED).count();
        long pending = open + assigned;

        Long totalStudents = null;
        Long totalStaff = null;
        List<IssueStatsResponse.CategoryCount> categoryStats = List.of();
        List<IssueStatsResponse.MonthlyCount> monthlyTrends = List.of();
        List<IssueStatsResponse.StaffWorkloadItem> staffWorkload = List.of();
        Long totalBookings = null;
        Long pendingBookings = null;
        Long approvedBookings = null;

        if (Role.ADMIN.equals(role)) {
            totalStudents = userRepository.countByRole_RoleName(Role.STUDENT);
            totalStaff = userRepository.countByRole_RoleName(Role.STAFF);

            Map<String, Long> countsByCategory = new LinkedHashMap<>();
            Map<String, Long> countsByMonth = new TreeMap<>();
            for (Issue issue : scopedIssues) {
                String catName = issue.getCategory() != null ? issue.getCategory().getName() : "Uncategorized";
                countsByCategory.merge(catName, 1L, Long::sum);
                if (issue.getCreatedAt() != null) {
                    countsByMonth.merge(MONTH_FMT.format(issue.getCreatedAt()), 1L, Long::sum);
                }
            }
            categoryStats = countsByCategory.entrySet().stream()
                    .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder()))
                    .map(e -> new IssueStatsResponse.CategoryCount(e.getKey(), e.getValue()))
                    .toList();
            monthlyTrends = countsByMonth.entrySet().stream()
                    .map(e -> new IssueStatsResponse.MonthlyCount(e.getKey(), e.getValue()))
                    .toList();

            Map<Long, List<Issue>> issuesByStaff = new LinkedHashMap<>();
            for (Issue issue : scopedIssues) {
                assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issue.getId())
                        .ifPresent(a -> issuesByStaff
                                .computeIfAbsent(a.getAssignedToUserId(), k -> new java.util.ArrayList<>())
                                .add(issue));
            }

            staffWorkload = userRepository.findByRole_RoleNameOrderByUserIdAsc(Role.STAFF).stream()
                    .map(staff -> {
                        List<Issue> assignedList = issuesByStaff.getOrDefault(staff.getUserId(), List.of());
                        long sPending = assignedList.stream()
                                .filter(i -> i.getStatus() == Issue.Status.OPEN || i.getStatus() == Issue.Status.ASSIGNED)
                                .count();
                        long sInProg = assignedList.stream()
                                .filter(i -> i.getStatus() == Issue.Status.IN_PROGRESS)
                                .count();
                        long sResolved = assignedList.stream()
                                .filter(i -> i.getStatus() == Issue.Status.RESOLVED)
                                .count();
                        return new IssueStatsResponse.StaffWorkloadItem(
                                staff.getUserId(),
                                staff.getName(),
                                staff.getStaffId(),
                                staff.getDepartment(),
                                assignedList.size(),
                                sPending,
                                sInProg,
                                sResolved
                        );
                    })
                    .toList();

            List<Booking> allBookings = bookingRepository.findAll();
            totalBookings = (long) allBookings.size();
            pendingBookings = allBookings.stream().filter(b -> b.getStatus() == Booking.Status.PENDING).count();
            approvedBookings = allBookings.stream().filter(b -> b.getStatus() == Booking.Status.APPROVED).count();
        }

        return new IssueStatsResponse(
                total,
                open,
                assigned,
                pending,
                inProgress,
                resolved,
                rejected,
                totalStudents,
                totalStaff,
                categoryStats,
                monthlyTrends,
                staffWorkload,
                totalBookings,
                pendingBookings,
                approvedBookings
        );
    }

    private List<Issue> getScopedIssues(User actor) {
        String role = actor.getRole().getRoleName();
        if (Role.ADMIN.equals(role)) {
            return issueRepository.findAllByOrderByCreatedAtDesc();
        }
        if (Role.STUDENT.equals(role)) {
            return issueRepository.findByReportedByUserIdOrderByCreatedAtDesc(actor.getUserId());
        }
        if (Role.STAFF.equals(role)) {
            List<Issue> all = issueRepository.findAllByOrderByCreatedAtDesc();
            return all.stream()
                    .filter(issue -> assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issue.getId())
                            .map(a -> Objects.equals(a.getAssignedToUserId(), actor.getUserId()))
                            .orElse(false))
                    .toList();
        }
        return List.of();
    }

    private void verifyCanAccessIssue(Issue issue, User actor) {
        String role = actor.getRole().getRoleName();
        if (Role.ADMIN.equals(role)) {
            return;
        }
        if (Role.STUDENT.equals(role) && Objects.equals(issue.getReportedByUserId(), actor.getUserId())) {
            return;
        }
        if (Role.STAFF.equals(role)) {
            boolean isAssignedToStaff = assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issue.getId())
                    .map(a -> Objects.equals(a.getAssignedToUserId(), actor.getUserId()))
                    .orElse(false);
            if (isAssignedToStaff) {
                return;
            }
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this complaint");
    }

    private Issue findIssueOrThrow(Long issueId) {
        return issueRepository.findById(issueId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Issue not found: " + issueId));
    }

    private Map<Long, User> loadUsersMap() {
        return userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity(), (a, b) -> a));
    }

    private IssueResponse toIssueResponse(Issue issue, Map<Long, User> usersById) {
        User reporter = issue.getReportedByUserId() != null ? usersById.get(issue.getReportedByUserId()) : null;

        Optional<IssueAssignment> latestAssignment =
                assignmentRepository.findFirstByIssueIdOrderByAssignedAtDesc(issue.getId());
        Long staffId = latestAssignment.map(IssueAssignment::getAssignedToUserId).orElse(null);
        User staffUser = staffId != null ? usersById.get(staffId) : null;

        String latestRemarks = historyRepository.findFirstByIssueIdOrderByChangedAtDesc(issue.getId())
                .map(IssueHistory::getRemarks)
                .orElse(null);

        return new IssueResponse(
                issue.getId(),
                issue.getTitle(),
                issue.getDescription(),
                issue.getLocation(),
                issue.getPriority(),
                issue.getStatus(),
                issue.getCategory() != null ? issue.getCategory().getId() : null,
                issue.getCategory() != null ? issue.getCategory().getName() : null,
                issue.getReportedByUserId(),
                reporter != null ? reporter.getName() : null,
                reporter != null ? reporter.getEmail() : null,
                staffId,
                staffUser != null ? staffUser.getName() : null,
                latestRemarks,
                issue.getCreatedAt(),
                issue.getUpdatedAt()
        );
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
