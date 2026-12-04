package com.college.campusadmin.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.user.User;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(
            "OneSpaceDevelopmentSecretKey2026SecureKey123456789", 86400000L);

    @Test
    void generateAndValidateToken_extractsEmailAndRole() {
        Role role = new Role(Role.ADMIN);
        User user = new User();
        user.setUserId(1L);
        user.setEmail("admin@onespace.edu");
        user.setRole(role);

        String token = jwtService.generateToken(user);

        assertThat(jwtService.extractEmail(token)).isEqualTo("admin@onespace.edu");
        assertThat(jwtService.extractRole(token)).isEqualTo("ADMIN");
        assertThat(jwtService.isTokenValid(token, "admin@onespace.edu")).isTrue();
        assertThat(jwtService.isTokenValid(token, "other@onespace.edu")).isFalse();
    }
}
