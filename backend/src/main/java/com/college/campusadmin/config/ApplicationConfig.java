package com.college.campusadmin.config;

import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;

/**
 * Core application configuration for authentication beans and initial database seeding.
 */
@Configuration
public class ApplicationConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationProvider authenticationProvider(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config)
            throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public CommandLineRunner seedDefaultRolesAndAdmin(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate) {
        return args -> {
            for (String roleName : List.of(Role.STUDENT, Role.STAFF, Role.ADMIN)) {
                if (!roleRepository.existsByRoleName(roleName)) {
                    roleRepository.save(new Role(roleName));
                }
            }

            Role studentRole = roleRepository.findByRoleName(Role.STUDENT)
                    .orElseThrow(() -> new IllegalStateException("STUDENT role not found"));
            jdbcTemplate.update(
                    "UPDATE users SET role_id = ? WHERE role_id IS NULL",
                    studentRole.getRoleId()
            );

            final String defaultAdminEmail = "admin@onespace.edu";
            if (userRepository.findByEmail(defaultAdminEmail).isEmpty()) {
                Role adminRole = roleRepository.findByRoleName(Role.ADMIN)
                        .orElseThrow(() -> new IllegalStateException("ADMIN role not found"));

                User admin = new User();
                admin.setName("System Admin");
                admin.setEmail(defaultAdminEmail);
                admin.setPassword(passwordEncoder.encode("Admin@123"));
                admin.setDepartment("Administration");
                admin.setRole(adminRole);
                userRepository.save(admin);
            }
        };
    }
}
