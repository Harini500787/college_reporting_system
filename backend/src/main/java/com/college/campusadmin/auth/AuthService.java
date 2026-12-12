
package com.college.campusadmin.auth;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.security.JwtService;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;
import com.college.campusadmin.user.UserService;

/**
 * Handles student registration, pending-approval staff registration,
 * status checks, and JWT login.
 */
@Service
public class AuthService {

    private final UserService userService;
    private final UserRepository userRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserService userService,
            UserRepository userRepository,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this(userService, userRepository, authenticationManager, jwtService, null);
    }

    @Autowired
    public AuthService(
            UserService userService,
            UserRepository userRepository,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    // STUDENT REGISTRATION
    public RegisterResponse register(RegisterRequest request) {

        // Check password confirmation
        if (!request.password().equals(request.confirmPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password and confirm password do not match."
            );
        }

        // Verify Student ID and email against the student registry
        User user = userService.registerStudent(
                request.registerNumber(),
                request.email(),
                request.password()
        );

        return new RegisterResponse(
                "Registration successful",
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRegisterNumber(),
                user.getDepartment(),
                user.getYear(),
                user.getRole().getRoleName()
        );
    }

    // STAFF REGISTRATION
    public StaffRegisterResponse registerStaff(StaffRegisterRequest request) {

        User staff = userService.registerStaffPendingApproval(
                request.name(),
                request.email(),
                request.staffId(),
                request.department(),
                request.designation(),
                request.password()
        );

        return new StaffRegisterResponse(
                "Your registration request has been submitted successfully. Please wait for Admin approval before accessing the Staff Portal.",
                staff.getUserId(),
                staff.getName(),
                staff.getEmail(),
                staff.getStaffId(),
                staff.getDepartment(),
                staff.getDesignation(),
                staff.getRole().getRoleName(),
                staff.getApprovalStatus()
        );
    }

    // STAFF REGISTRATION STATUS
    public StaffRegistrationStatusResponse checkStaffStatus(String email) {
        return userService.getStaffRegistrationStatus(email);
    }

    // LOGIN FOR STUDENT, STAFF, AND ADMIN
    public LoginResponse login(LoginRequest request) {

        String rawIdentifier = request.email().trim();
        String normalizedEmail = rawIdentifier.toLowerCase();

        User candidate = userRepository.findByEmail(normalizedEmail)
                .or(() -> userRepository.findByAdminIdIgnoreCase(rawIdentifier))
                .orElse(null);

        if (candidate == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Incorrect email or password."
            );
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            candidate.getEmail(),
                            request.password()
                    )
            );

        } catch (DisabledException ex) {

            if (passwordEncoder != null
                    && !passwordEncoder.matches(
                            request.password(),
                            candidate.getPassword())) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Incorrect email or password."
                );
            }

            throw buildDisabledAccountException(candidate);

        } catch (BadCredentialsException ex) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Incorrect email or password."
            );
        }

        String token = jwtService.generateToken(candidate);

        return new LoginResponse(
                "Login successful",
                token,
                candidate.getUserId(),
                candidate.getName(),
                candidate.getEmail(),
                candidate.getRole().getRoleName()
        );
    }

    // HANDLE DISABLED ACCOUNTS
    private ResponseStatusException buildDisabledAccountException(User disabledUser) {

        boolean isStaff = disabledUser.getRole() != null
                && Role.STAFF.equalsIgnoreCase(
                        disabledUser.getRole().getRoleName()
                );

        if (isStaff) {

            if (User.APPROVAL_PENDING.equalsIgnoreCase(
                    disabledUser.getApprovalStatus())
                    || User.ACCOUNT_PENDING.equalsIgnoreCase(
                            disabledUser.getAccountStatus())) {

                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Your registration is waiting for Admin approval."
                );
            }

            if (User.APPROVAL_REJECTED.equalsIgnoreCase(
                    disabledUser.getApprovalStatus())
                    || User.ACCOUNT_REJECTED.equalsIgnoreCase(
                            disabledUser.getAccountStatus())) {

                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Your registration request was not approved. Please contact the OneSpace administrator."
                );
            }

            if (!disabledUser.isActive()
                    || User.ACCOUNT_SUSPENDED.equalsIgnoreCase(
                            disabledUser.getAccountStatus())) {

                return new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Your staff account has been suspended or deactivated. Please contact the OneSpace administrator."
                );
            }
        }

        return new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Your account is inactive. Contact an administrator."
        );
    }
}
