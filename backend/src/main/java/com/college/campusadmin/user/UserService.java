
package com.college.campusadmin.user;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.college.campusadmin.auth.StaffRegistrationStatusResponse;
import com.college.campusadmin.notification.NotificationService;
import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;
import com.college.campusadmin.student.StudentRegistry;
import com.college.campusadmin.student.StudentRegistryRepository;

@Service
public class UserService {

    private static final String ADMIN_STAFF_REQUEST_CHANNEL = "ADMIN_STAFF_REQUESTS";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final StudentRegistryRepository studentRegistryRepository;

    @Autowired
    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService,
            StudentRegistryRepository studentRegistryRepository) {

        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
        this.studentRegistryRepository = studentRegistryRepository;
    }

    // STUDENT REGISTRATION

    @Transactional
    public User registerStudent(
            String studentId,
            String email,
            String rawPassword) {

        String normalizedEmail = email.trim().toLowerCase();
        String normalizedStudentId = studentId.trim().toUpperCase();

        // Check whether the student ID and email match an eligible registry record.
        StudentRegistry student = studentRegistryRepository
                .findByStudentIdAndOfficialEmailAndEligibilityStatus(
                        normalizedStudentId,
                        normalizedEmail,
                        "ELIGIBLE")
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Student ID and official email do not match our college records, or the student is not eligible."));

        // Prevent duplicate accounts.
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered");
        }

        if (userRepository.existsByRegisterNumber(normalizedStudentId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Student ID is already registered");
        }

        // Retrieve the Student role.
        Role studentRole = roleRepository.findByRoleName(Role.STUDENT)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Default STUDENT role is not configured"));

        // Create the Student account using registry information.
        User user = new User();

        user.setName(student.getFullName());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRegisterNumber(normalizedStudentId);
        user.setDepartment(student.getDepartment());
        user.setYear(student.getYearOfStudy());

        user.setActive(true);
        user.setApprovalStatus(User.APPROVAL_APPROVED);
        user.setAccountStatus(User.ACCOUNT_ACTIVE);
        user.setRole(studentRole);

        return userRepository.save(user);
    }

    // STAFF SELF-REGISTRATION

    @Transactional
    public User registerStaffPendingApproval(
            String name,
            String email,
            String staffId,
            String department,
            String designation,
            String rawPassword) {

        String normalizedEmail = email.trim().toLowerCase();
        String normalizedStaffId = staffId.trim().toUpperCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Official email is already registered");
        }

        if (userRepository.existsByStaffId(normalizedStaffId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff ID is already registered");
        }

        Role staffRole = roleRepository.findByRoleName(Role.STAFF)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "STAFF role is not configured"));

        User staff = new User();

        staff.setName(name.trim());
        staff.setEmail(normalizedEmail);
        staff.setStaffId(normalizedStaffId);
        staff.setDepartment(department.trim());
        staff.setDesignation(designation.trim());
        staff.setPassword(passwordEncoder.encode(rawPassword));

        staff.setActive(false);
        staff.setApprovalStatus(User.APPROVAL_PENDING);
        staff.setAccountStatus(User.ACCOUNT_PENDING);
        staff.setRole(staffRole);

        User saved = userRepository.save(staff);

        if (notificationService != null) {
            String rawMsg = "New Staff request: " + saved.getName()
                    + " (" + saved.getStaffId() + ", "
                    + saved.getDepartment() + ") - " + saved.getEmail();

            String safeMsg = rawMsg.length() > 250
                    ? rawMsg.substring(0, 247) + "..."
                    : rawMsg;

            notificationService.createNotification(
                    ADMIN_STAFF_REQUEST_CHANNEL, safeMsg);
        }

        return saved;
    }

    // ADMIN CREATES STAFF ACCOUNT

    @Transactional
    public UserProfileResponse createStaff(
            CreateStaffRequest request,
            String adminEmail) {

        String normalizedEmail = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered");
        }

        String normalizedStaffId =
                (request.staffId() != null && !request.staffId().isBlank())
                ? request.staffId().trim().toUpperCase()
                : null;

        if (normalizedStaffId != null
                && userRepository.existsByStaffId(normalizedStaffId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff ID is already registered");
        }

        Role staffRole = roleRepository.findByRoleName(Role.STAFF)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "STAFF role is not configured"));

        User staff = new User();

        staff.setName(request.name().trim());
        staff.setEmail(normalizedEmail);
        staff.setStaffId(normalizedStaffId);
        staff.setPassword(passwordEncoder.encode(request.password()));
        staff.setDepartment(request.department().trim());

        if (request.designation() != null
                && !request.designation().isBlank()) {
            staff.setDesignation(request.designation().trim());
        }

        staff.setActive(true);
        staff.setApprovalStatus(User.APPROVAL_APPROVED);
        staff.setAccountStatus(User.ACCOUNT_ACTIVE);
        staff.setApprovedBy(
                adminEmail != null ? adminEmail.trim().toLowerCase() : null);
        staff.setApprovedAt(LocalDateTime.now());
        staff.setRole(staffRole);

        return UserProfileResponse.from(userRepository.save(staff));
    }

    // STAFF REQUEST MANAGEMENT

    public List<UserProfileResponse> getStaffRequests(
            String status,
            String search) {

        String normalizedStatus =
                status != null ? status.trim().toUpperCase() : "";

        String term =
                search != null ? search.trim().toLowerCase() : "";

        return userRepository
                .findByRole_RoleNameOrderByCreatedAtDesc(Role.STAFF)
                .stream()
                .filter(staff -> {
                    if (normalizedStatus.isEmpty()
                            || "ALL".equals(normalizedStatus)) {
                        return true;
                    }

                    if ("APPROVED".equals(normalizedStatus)
                            || "ACTIVE".equals(normalizedStatus)) {
                        return User.APPROVAL_APPROVED
                                .equalsIgnoreCase(staff.getApprovalStatus());
                    }

                    if ("SUSPENDED".equals(normalizedStatus)) {
                        return User.ACCOUNT_SUSPENDED
                                .equalsIgnoreCase(staff.getAccountStatus());
                    }

                    return normalizedStatus.equalsIgnoreCase(
                            staff.getApprovalStatus())
                            || normalizedStatus.equalsIgnoreCase(
                                    staff.getAccountStatus());
                })
                .filter(staff -> term.isEmpty()
                        || (staff.getName() != null
                        && staff.getName().toLowerCase().contains(term))
                        || (staff.getEmail() != null
                        && staff.getEmail().toLowerCase().contains(term))
                        || (staff.getStaffId() != null
                        && staff.getStaffId().toLowerCase().contains(term))
                        || (staff.getDepartment() != null
                        && staff.getDepartment().toLowerCase().contains(term))
                        || (staff.getDesignation() != null
                        && staff.getDesignation().toLowerCase().contains(term)))
                .map(UserProfileResponse::from)
                .toList();
    }

    public StaffRequestSummaryResponse getStaffRequestSummary() {

        List<User> allStaff =
                userRepository.findByRole_RoleNameOrderByUserIdAsc(Role.STAFF);

        long pending = 0;
        long approved = 0;
        long rejected = 0;
        long active = 0;
        long suspended = 0;

        for (User staff : allStaff) {

            if (User.APPROVAL_PENDING.equalsIgnoreCase(
                    staff.getApprovalStatus())) {
                pending++;

            } else if (User.APPROVAL_REJECTED.equalsIgnoreCase(
                    staff.getApprovalStatus())) {
                rejected++;

            } else if (User.APPROVAL_APPROVED.equalsIgnoreCase(
                    staff.getApprovalStatus())) {
                approved++;

                if (staff.isActive()
                        && User.ACCOUNT_ACTIVE.equalsIgnoreCase(
                                staff.getAccountStatus())) {
                    active++;
                } else {
                    suspended++;
                }
            }
        }

        return new StaffRequestSummaryResponse(
                pending,
                approved,
                rejected,
                active,
                suspended,
                allStaff.size());
    }

    // APPROVE STAFF REQUEST

    @Transactional
    public UserProfileResponse approveStaffRequest(
            Long userId,
            String adminEmail) {

        User staff = loadStaffOrThrow(userId);
        ensureNotSelfAction(staff, adminEmail, "approve");

        staff.setApprovalStatus(User.APPROVAL_APPROVED);
        staff.setAccountStatus(User.ACCOUNT_ACTIVE);
        staff.setActive(true);
        staff.setApprovedBy(
                adminEmail != null ? adminEmail.trim().toLowerCase() : "admin");
        staff.setApprovedAt(LocalDateTime.now());
        staff.setRejectedBy(null);
        staff.setRejectedAt(null);

        return UserProfileResponse.from(userRepository.save(staff));
    }

    // REJECT STAFF REQUEST

    @Transactional
    public UserProfileResponse rejectStaffRequest(
            Long userId,
            String adminEmail) {

        User staff = loadStaffOrThrow(userId);
        ensureNotSelfAction(staff, adminEmail, "reject");

        staff.setApprovalStatus(User.APPROVAL_REJECTED);
        staff.setAccountStatus(User.ACCOUNT_REJECTED);
        staff.setActive(false);
        staff.setRejectedBy(
                adminEmail != null ? adminEmail.trim().toLowerCase() : "admin");
        staff.setRejectedAt(LocalDateTime.now());

        return UserProfileResponse.from(userRepository.save(staff));
    }

    @Transactional
    public UserProfileResponse updateStaffApproval(
            Long userId,
            String approvalStatus,
            String adminEmail) {

        String normalized =
                approvalStatus != null
                ? approvalStatus.trim().toUpperCase()
                : "";

        if (User.APPROVAL_APPROVED.equals(normalized)) {
            return approveStaffRequest(userId, adminEmail);
        }

        if (User.APPROVAL_REJECTED.equals(normalized)) {
            return rejectStaffRequest(userId, adminEmail);
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Approval status must be APPROVED or REJECTED");
    }

    // ACTIVATE OR SUSPEND STAFF

    @Transactional
    public UserProfileResponse updateStaffActiveStatus(
            Long userId,
            boolean active) {

        User staff = loadStaffOrThrow(userId);

        if (active && !User.APPROVAL_APPROVED.equalsIgnoreCase(
                staff.getApprovalStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Staff registration request must be approved before activation");
        }

        staff.setActive(active);
        staff.setAccountStatus(
                active ? User.ACCOUNT_ACTIVE : User.ACCOUNT_SUSPENDED);

        return UserProfileResponse.from(userRepository.save(staff));
    }

    // CHECK STAFF REGISTRATION STATUS

    public StaffRegistrationStatusResponse getStaffRegistrationStatus(
            String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required");
        }

        String normalized = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalized).orElse(null);

        if (user == null || user.getRole() == null
                || !Role.STAFF.equalsIgnoreCase(
                        user.getRole().getRoleName())) {

            return new StaffRegistrationStatusResponse(
                    "NOT_FOUND",
                    "No staff registration request found for "
                            + normalized + ".",
                    null,
                    normalized,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null);
        }

        String status;
        String message;

        if (User.APPROVAL_PENDING.equalsIgnoreCase(
                user.getApprovalStatus())
                || User.ACCOUNT_PENDING.equalsIgnoreCase(
                        user.getAccountStatus())) {

            status = "PENDING";
            message = "Your registration is waiting for Admin approval.";

        } else if (User.APPROVAL_REJECTED.equalsIgnoreCase(
                user.getApprovalStatus())
                || User.ACCOUNT_REJECTED.equalsIgnoreCase(
                        user.getAccountStatus())) {

            status = "REJECTED";
            message = "Your registration request was not approved. "
                    + "Please contact the OneSpace administrator.";

        } else if (!user.isActive()
                || User.ACCOUNT_SUSPENDED.equalsIgnoreCase(
                        user.getAccountStatus())) {

            status = "SUSPENDED";
            message = "Your staff account has been suspended or "
                    + "deactivated. Please contact the OneSpace administrator.";

        } else {
            status = "ACTIVE";
            message = "Your staff account is approved and active. "
                    + "You can now sign in at Staff Login.";
        }

        return new StaffRegistrationStatusResponse(
                status,
                message,
                user.getName(),
                user.getEmail(),
                user.getStaffId(),
                user.getDepartment(),
                user.getDesignation(),
                user.getCreatedAt(),
                user.getApprovedAt(),
                user.getRejectedAt());
    }

    // HELPER METHODS

    private User loadStaffOrThrow(Long userId) {

        User staff = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Staff member not found"));

        if (staff.getRole() == null
                || !Role.STAFF.equals(staff.getRole().getRoleName())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Target user is not a staff account");
        }

        return staff;
    }

    private void ensureNotSelfAction(
            User target,
            String actorEmail,
            String action) {

        if (actorEmail != null
                && actorEmail.trim().equalsIgnoreCase(target.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot " + action + " your own account");
        }
    }

    // PROFILE MANAGEMENT

    public UserProfileResponse getProfile(String email) {
        return UserProfileResponse.from(findByEmailOrThrow(email));
    }

    @Transactional
    public UserProfileResponse updateProfile(
            String email,
            UpdateProfileRequest request) {

        User user = findByEmailOrThrow(email);

        user.setName(request.name().trim());
        user.setDepartment(request.department().trim());

        if (request.designation() != null
                && !request.designation().isBlank()) {
            user.setDesignation(request.designation().trim());
        }

        if (request.year() != null) {
            user.setYear(request.year());

        } else if (user.getRole() != null
                && Role.STUDENT.equals(user.getRole().getRoleName())
                && user.getYear() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Year is required for students");
        }

        User saved = userRepository.save(user);

        return UserProfileResponse.from(saved);
    }

    // CHANGE PASSWORD

    @Transactional
    public void changePassword(
            String email,
            ChangePasswordRequest request) {

        User user = findByEmailOrThrow(email);

        if (!passwordEncoder.matches(
                request.currentPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Current password is incorrect");
        }

        if (passwordEncoder.matches(
                request.newPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different from current password");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    // USER LISTING

    public List<UserProfileResponse> getAllUsers() {

        return userRepository.findAllByOrderByUserIdAsc()
                .stream()
                .map(UserProfileResponse::from)
                .toList();
    }

    public List<UserProfileResponse> getStaffUsers() {

        return userRepository
                .findByRole_RoleNameOrderByUserIdAsc(Role.STAFF)
                .stream()
                .map(UserProfileResponse::from)
                .toList();
    }

    public User findByEmailOrThrow(String email) {

        String normalizedEmail = email.trim().toLowerCase();

        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));
    }
}
