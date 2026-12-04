package com.college.campusadmin.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.college.campusadmin.auth.AuthController;
import com.college.campusadmin.auth.AuthService;
import com.college.campusadmin.exception.GlobalExceptionHandler;
import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;
import com.college.campusadmin.security.JwtService;

class AuthAndUserControllerTest {

    private MockMvc mockMvc;
    private UserService userService;
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        Map<Long, User> usersById = new HashMap<>();
        AtomicLong seq = new AtomicLong(1);
        passwordEncoder = new BCryptPasswordEncoder();

        Role studentRole = new Role(Role.STUDENT);
        studentRole.setRoleId(1L);

        UserRepository userRepo = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "save" -> {
                        User u = (User) args[0];
                        if (u.getUserId() == null) {
                            u.setUserId(seq.getAndIncrement());
                        }
                        usersById.put(u.getUserId(), u);
                        yield u;
                    }
                    case "findByEmail" -> {
                        String email = (String) args[0];
                        yield usersById.values().stream()
                                .filter(u -> email.equals(u.getEmail()))
                                .findFirst();
                    }
                    case "existsByEmail" -> {
                        String email = (String) args[0];
                        yield usersById.values().stream().anyMatch(u -> email.equals(u.getEmail()));
                    }
                    case "existsByRegisterNumber" -> {
                        String reg = (String) args[0];
                        yield usersById.values().stream().anyMatch(u -> reg.equals(u.getRegisterNumber()));
                    }
                    case "findAllByOrderByUserIdAsc" -> new ArrayList<>(usersById.values());
                    default -> throw new UnsupportedOperationException(method.getName());
                });

        RoleRepository roleRepo = (RoleRepository) Proxy.newProxyInstance(
                RoleRepository.class.getClassLoader(),
                new Class<?>[]{RoleRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findByRoleName" -> Role.STUDENT.equals(args[0]) ? Optional.of(studentRole) : Optional.empty();
                    default -> throw new UnsupportedOperationException(method.getName());
                });

        userService = new UserService(userRepo, roleRepo, passwordEncoder);

        AuthenticationManager authManager = authentication -> {
            String email = authentication.getName();
            String rawPassword = String.valueOf(authentication.getCredentials());
            User user = userRepo.findByEmail(email)
                    .orElseThrow(() -> new BadCredentialsException("Bad credentials"));
            if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
                throw new BadCredentialsException("Bad credentials");
            }
            return new UsernamePasswordAuthenticationToken(email, null, List.of());
        };

        JwtService jwtService = new JwtService("OneSpaceDevelopmentSecretKey2026SecureKey123456789", 86400000L);
        AuthService authService = new AuthService(userService, userRepo, authManager, jwtService);

        mockMvc = MockMvcBuilders.standaloneSetup(
                        new AuthController(authService),
                        new UserController(userService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void fullAuthAndUserFlow_succeeds() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Alice",
                                  "email": "alice@campus.edu",
                                  "password": "Password@123",
                                  "registerNumber": "REG101",
                                  "department": "CSE",
                                  "year": 2
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value(1))
                .andExpect(jsonPath("$.role").value("STUDENT"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "alice@campus.edu",
                                  "password": "Password@123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("STUDENT"));

        Authentication auth = new UsernamePasswordAuthenticationToken("alice@campus.edu", null);

        mockMvc.perform(get("/api/users/profile").principal(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alice@campus.edu"))
                .andExpect(jsonPath("$.registerNumber").value("REG101"));

        mockMvc.perform(put("/api/users/profile")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Alice Updated",
                                  "department": "IT",
                                  "year": 3
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Updated"))
                .andExpect(jsonPath("$.department").value("IT"))
                .andExpect(jsonPath("$.year").value(3));

        mockMvc.perform(put("/api/users/change-password")
                        .principal(auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "Password@123",
                                  "newPassword": "NewPassword@123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password changed successfully"));

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("alice@campus.edu"));

        assertThat(userService.getAllUsers()).hasSize(1);
    }
}
