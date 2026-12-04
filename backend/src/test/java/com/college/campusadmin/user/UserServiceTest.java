package com.college.campusadmin.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;

class UserServiceTest {

    private Map<Long, User> usersById;
    private Map<String, Role> rolesByName;
    private AtomicLong userIdSeq;
    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        usersById = new HashMap<>();
        rolesByName = new HashMap<>();
        userIdSeq = new AtomicLong(1);
        passwordEncoder = new BCryptPasswordEncoder();

        Role studentRole = new Role(Role.STUDENT);
        studentRole.setRoleId(1L);
        rolesByName.put(Role.STUDENT, studentRole);

        Role adminRole = new Role(Role.ADMIN);
        adminRole.setRoleId(2L);
        rolesByName.put(Role.ADMIN, adminRole);

        UserRepository userRepo = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "save" -> {
                        User u = (User) args[0];
                        if (u.getUserId() == null) {
                            u.setUserId(userIdSeq.getAndIncrement());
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
                    case "findByRoleName" -> Optional.ofNullable(rolesByName.get((String) args[0]));
                    case "existsByRoleName" -> rolesByName.containsKey((String) args[0]);
                    default -> throw new UnsupportedOperationException(method.getName());
                });

        userService = new UserService(userRepo, roleRepo, passwordEncoder);
    }

    @Test
    void registerStudent_savesEncodedPasswordAndStudentRole() {
        User saved = userService.registerStudent(
                " Alice ", " ALICE@CAMPUS.EDU ", "Password@123", " REG101 ", " CSE ", 2);

        assertThat(saved.getUserId()).isEqualTo(1L);
        assertThat(saved.getName()).isEqualTo("Alice");
        assertThat(saved.getEmail()).isEqualTo("alice@campus.edu");
        assertThat(saved.getRegisterNumber()).isEqualTo("REG101");
        assertThat(saved.getDepartment()).isEqualTo("CSE");
        assertThat(saved.getYear()).isEqualTo(2);
        assertThat(saved.getRole().getRoleName()).isEqualTo(Role.STUDENT);
        assertThat(passwordEncoder.matches("Password@123", saved.getPassword())).isTrue();
    }

    @Test
    void registerStudent_duplicateEmailThrowsConflict() {
        userService.registerStudent("Alice", "alice@campus.edu", "Password@123", "REG101", "CSE", 2);

        assertThatThrownBy(() -> userService.registerStudent(
                "Alice Two", "alice@campus.edu", "Password@123", "REG102", "CSE", 2))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void updateProfile_updatesAllowedFields() {
        userService.registerStudent("Alice", "alice@campus.edu", "Password@123", "REG101", "ECE", 1);

        UserProfileResponse response = userService.updateProfile(
                "alice@campus.edu", new UpdateProfileRequest("New Name", "CSE", 3));

        assertThat(response.name()).isEqualTo("New Name");
        assertThat(response.department()).isEqualTo("CSE");
        assertThat(response.year()).isEqualTo(3);
        assertThat(response.role()).isEqualTo(Role.STUDENT);
    }

    @Test
    void changePassword_verifiesCurrentPasswordAndEncodesNewPassword() {
        User user = userService.registerStudent(
                "Alice", "alice@campus.edu", "OldPass@123", "REG101", "CSE", 2);

        userService.changePassword("alice@campus.edu",
                new ChangePasswordRequest("OldPass@123", "NewPass@123"));

        assertThat(passwordEncoder.matches("NewPass@123", user.getPassword())).isTrue();
    }

    @Test
    void changePassword_wrongCurrentPasswordThrowsBadRequest() {
        userService.registerStudent("Alice", "alice@campus.edu", "OldPass@123", "REG101", "CSE", 2);

        assertThatThrownBy(() -> userService.changePassword("alice@campus.edu",
                new ChangePasswordRequest("WrongPass", "NewPass@123")))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void getAllUsers_mapsAllUsers() {
        userService.registerStudent("Alice", "alice@campus.edu", "OldPass@123", "REG101", "CSE", 2);

        List<UserProfileResponse> users = userService.getAllUsers();
        assertThat(users).hasSize(1);
        assertThat(users.get(0).email()).isEqualTo("alice@campus.edu");
        assertThat(users.get(0).role()).isEqualTo(Role.STUDENT);
    }
}
