package com.college.campusadmin.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.college.campusadmin.security.JwtService;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;
import com.college.campusadmin.user.UserService;

/**
 * Handles user registration and authentication workflows including JWT issuance.
 */
@Service
public class AuthService {

    private final UserService userService;
    private final UserRepository userRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserService userService,
            UserRepository userRepository,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public RegisterResponse register(RegisterRequest request) {
        User user = userService.registerStudent(
                request.name(),
                request.email(),
                request.password(),
                request.registerNumber(),
                request.department(),
                request.year()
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

    public LoginResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        String token = jwtService.generateToken(user);

        return new LoginResponse(
                "Login successful",
                token,
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole().getRoleName()
        );
    }
}
