package com.college.campusadmin.user;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;

/**
 * Business logic for user registration, profile management, password updates, and admin user listing.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public User registerStudent(
            String name,
            String email,
            String rawPassword,
            String registerNumber,
            String department,
            Integer year) {

        String normalizedEmail = email.trim().toLowerCase();
        String normalizedRegisterNumber = registerNumber.trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        if (userRepository.existsByRegisterNumber(normalizedRegisterNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Register number is already registered");
        }

        Role studentRole = roleRepository.findByRoleName(Role.STUDENT)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR, "Default STUDENT role is not configured"));

        User user = new User();
        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRegisterNumber(normalizedRegisterNumber);
        user.setDepartment(department.trim());
        user.setYear(year);
        user.setRole(studentRole);

        return userRepository.save(user);
    }

    public UserProfileResponse getProfile(String email) {
        return UserProfileResponse.from(findByEmailOrThrow(email));
    }

    @Transactional
    public UserProfileResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = findByEmailOrThrow(email);
        user.setName(request.name().trim());
        user.setDepartment(request.department().trim());
        user.setYear(request.year());

        User saved = userRepository.save(user);
        return UserProfileResponse.from(saved);
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = findByEmailOrThrow(email);

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "New password must be different from current password");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public List<UserProfileResponse> getAllUsers() {
        return userRepository.findAllByOrderByUserIdAsc()
                .stream()
                .map(UserProfileResponse::from)
                .toList();
    }

    private User findByEmailOrThrow(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
