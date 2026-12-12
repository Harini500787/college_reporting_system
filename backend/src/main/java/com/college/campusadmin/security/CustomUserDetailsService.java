package com.college.campusadmin.security;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;

/**
 * Loads application {@link User} records as Spring Security {@link UserDetails},
 * enforcing active status and approval state on every login and JWT check.
 */
@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String trimmed = identifier == null ? "" : identifier.trim();
        String normalizedEmail = trimmed.toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .or(() -> userRepository.findByAdminIdIgnoreCase(trimmed))
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + trimmed));

        boolean enabled = user.isActive();
        if (enabled && user.getRole() != null && Role.STAFF.equalsIgnoreCase(user.getRole().getRoleName())) {
            enabled = User.APPROVAL_APPROVED.equalsIgnoreCase(user.getApprovalStatus())
                    && User.ACCOUNT_ACTIVE.equalsIgnoreCase(user.getAccountStatus());
        }

        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPassword())
                .roles(user.getRole().getRoleName())
                .disabled(!enabled)
                .build();
    }
}
