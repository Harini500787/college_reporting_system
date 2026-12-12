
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
import com.college.campusadmin.student.StudentRegistry;
import com.college.campusadmin.student.StudentRegistryRepository;

class AuthAndUserControllerTest {

    private MockMvc mockMvc;
    private UserService userService;
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {

        Map<Long, User> usersById = new HashMap<>();
        AtomicLong seq = new AtomicLong(1);

        passwordEncoder = new BCryptPasswordEncoder();

        // Student role
        Role studentRole = new Role(Role.STUDENT);
        studentRole.setRoleId(1L);

        // User repository mock
        UserRepository userRepo = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> switch (method.getName()) {

                    case "save" -> {
                        User user = (User) args[0];

                        if (user.getUserId() == null) {
                            user.setUserId(seq.getAndIncrement());
                        }

                        usersById.put(user.getUserId(), user);
                        yield user;
                    }

                    case "findByEmail" -> {
                        String email = (String) args[0];

                        yield usersById.values().stream()
                                .filter(user -> email.equals(user.getEmail()))
                                .findFirst();
                    }

                    case "existsByEmail" -> {
                        String email = (String) args[0];

                        yield usersById.values().stream()
                                .anyMatch(user -> email.equals(user.getEmail()));
                    }

                    case "existsByRegisterNumber" -> {
                        String registerNumber = (String) args[0];

                        yield usersById.values().stream()
                                .anyMatch(user -> registerNumber.equals(user.getRegisterNumber()));
                    }

                    case "findAllByOrderByUserIdAsc" ->
                            new ArrayList<>(usersById.values());

                    default -> throw new UnsupportedOperationException(
                            method.getName());
                });

        // Role repository mock
        RoleRepository roleRepo = (RoleRepository) Proxy.newProxyInstance(
                RoleRepository.class.getClassLoader(),
                new Class<?>[]{RoleRepository.class},
                (proxy, method, args) -> switch (method.getName()) {

                    case "findByRoleName" ->
                            Role.STUDENT.equals(args[0])
                                    ? Optional.of(studentRole)
                                    : Optional.empty();

                    default -> throw new UnsupportedOperationException(
                            method.getName());
                });

        // Student registry test record
        StudentRegistry student = new StudentRegistry();

        student.setStudentId("S0001");
        student.setFullName("Alice");
        student.setOfficialEmail("student0001@example.edu");
        student.setDepartment("CSE");
        student.setYearOfStudy(2);
        student.setEligibilityStatus("ELIGIBLE");

        // Student registry repository mock
        StudentRegistryRepository studentRegistryRepo =
                (StudentRegistryRepository) Proxy.newProxyInstance(
                        StudentRegistryRepository.class.getClassLoader(),
                        new Class<?>[]{StudentRegistryRepository.class},
                        (proxy, method, args) -> switch (method.getName()) {

                            case "findByStudentIdAndOfficialEmailAndEligibilityStatus" ->
                                    "S0001".equals(args[0])
                                            && "student0001@example.edu".equals(args[1])
                                            && "ELIGIBLE".equals(args[2])
                                            ? Optional.of(student)
                                            : Optional.empty();

                            default -> throw new UnsupportedOperationException(
                                    method.getName());
                        });

        // Updated UserService constructor
        userService = new UserService(
                userRepo,
                roleRepo,
                passwordEncoder,
                null,
                studentRegistryRepo
        );

        // Authentication manager
        AuthenticationManager authManager = authentication -> {

            String email = authentication.getName();

            String rawPassword =
                    String.valueOf(authentication.getCredentials());

            User user = userRepo.findByEmail(email)
                    .orElseThrow(() ->
                            new BadCredentialsException("Bad credentials"));

            if (!passwordEncoder.matches(
                    rawPassword,
                    user.getPassword())) {

                throw new BadCredentialsException("Bad credentials");
            }

            return new UsernamePasswordAuthenticationToken(
                    email,
                    null,
                    List.of()
            );
        };

        // JWT service
        JwtService jwtService = new JwtService(
                "OneSpaceDevelopmentSecretKey2026SecureKey123456789",
                86400000L
        );

        AuthService authService = new AuthService(
                userService,
                userRepo,
                authManager,
                jwtService
        );

        // MockMvc setup
        mockMvc = MockMvcBuilders.standaloneSetup(
                        new AuthController(authService),
                        new UserController(userService)
                )
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void fullAuthAndUserFlow_succeeds() throws Exception {

        // 1. Student registration
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "registerNumber": "S0001",
                                  "email": "student0001@example.edu",
                                  "password": "Password@123",
                                  "confirmPassword": "Password@123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value(1))
                .andExpect(jsonPath("$.role").value("STUDENT"));

        // 2. Student login
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "student0001@example.edu",
                                  "password": "Password@123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("STUDENT"));

        Authentication auth =
                new UsernamePasswordAuthenticationToken(
                        "student0001@example.edu",
                        null
                );

        // 3. Get student profile
        mockMvc.perform(get("/api/users/profile")
                        .principal(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email")
                        .value("student0001@example.edu"))
                .andExpect(jsonPath("$.registerNumber")
                        .value("S0001"));

        // 4. Update student profile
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
                .andExpect(jsonPath("$.name")
                        .value("Alice Updated"))
                .andExpect(jsonPath("$.department")
                        .value("IT"))
                .andExpect(jsonPath("$.year")
                        .value(3));

        // 5. Change password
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
                .andExpect(jsonPath("$.message")
                        .value("Password changed successfully"));

        // 6. Get all users
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email")
                        .value("student0001@example.edu"));

        // 7. Verify user count
        assertThat(userService.getAllUsers()).hasSize(1);
    }
}
