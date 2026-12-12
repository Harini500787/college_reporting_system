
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
import com.college.campusadmin.student.StudentRegistry;
import com.college.campusadmin.student.StudentRegistryRepository;

class UserServiceTest {

    private Map<Long, User> usersById;
    private Map<String, Role> rolesByName;
    private Map<String, StudentRegistry> studentsById;
    private AtomicLong userIdSeq;
    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {

        usersById = new HashMap<>();
        rolesByName = new HashMap<>();
        studentsById = new HashMap<>();
        userIdSeq = new AtomicLong(1);

        passwordEncoder = new BCryptPasswordEncoder();

        // Student role
        Role studentRole = new Role(Role.STUDENT);
        studentRole.setRoleId(1L);
        rolesByName.put(Role.STUDENT, studentRole);

        // Admin role
        Role adminRole = new Role(Role.ADMIN);
        adminRole.setRoleId(2L);
        rolesByName.put(Role.ADMIN, adminRole);

        // User repository mock
        UserRepository userRepo = (UserRepository) Proxy.newProxyInstance(
                UserRepository.class.getClassLoader(),
                new Class<?>[]{UserRepository.class},
                (proxy, method, args) -> switch (method.getName()) {

                    case "save" -> {
                        User user = (User) args[0];

                        if (user.getUserId() == null) {
                            user.setUserId(userIdSeq.getAndIncrement());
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
                                .anyMatch(user ->
                                        registerNumber.equals(user.getRegisterNumber()));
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
                            Optional.ofNullable(rolesByName.get((String) args[0]));

                    case "existsByRoleName" ->
                            rolesByName.containsKey((String) args[0]);

                    default -> throw new UnsupportedOperationException(
                            method.getName());
                });

        // Student registry repository mock
        StudentRegistryRepository studentRegistryRepo =
                (StudentRegistryRepository) Proxy.newProxyInstance(
                        StudentRegistryRepository.class.getClassLoader(),
                        new Class<?>[]{StudentRegistryRepository.class},
                        (proxy, method, args) -> switch (method.getName()) {

                            case "findByStudentIdAndOfficialEmailAndEligibilityStatus" -> {
                                String studentId = (String) args[0];
                                String email = (String) args[1];
                                String status = (String) args[2];

                                StudentRegistry student =
                                        studentsById.get(studentId);

                                if (student != null
                                        && email.equals(student.getOfficialEmail())
                                        && status.equals(student.getEligibilityStatus())) {
                                    yield Optional.of(student);
                                }

                                yield Optional.empty();
                            }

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
    }

    // Helper method to add fictional test students to registry
    private void addStudent(
            String studentId,
            String name,
            String email,
            String department,
            Integer year) {

        StudentRegistry student = new StudentRegistry();

        student.setStudentId(studentId);
        student.setFullName(name);
        student.setOfficialEmail(email);
        student.setDepartment(department);
        student.setYearOfStudy(year);
        student.setEligibilityStatus("ELIGIBLE");

        studentsById.put(studentId, student);
    }

    @Test
    void registerStudent_savesEncodedPasswordAndStudentRole() {

        addStudent(
                "S0001",
                "Alice",
                "alice@campus.edu",
                "CSE",
                2
        );

        User saved = userService.registerStudent(
                " S0001 ",
                " ALICE@CAMPUS.EDU ",
                "Password@123"
        );

        assertThat(saved.getUserId()).isEqualTo(1L);
        assertThat(saved.getName()).isEqualTo("Alice");
        assertThat(saved.getEmail()).isEqualTo("alice@campus.edu");
        assertThat(saved.getRegisterNumber()).isEqualTo("S0001");
        assertThat(saved.getDepartment()).isEqualTo("CSE");
        assertThat(saved.getYear()).isEqualTo(2);
        assertThat(saved.getRole().getRoleName()).isEqualTo(Role.STUDENT);

        assertThat(passwordEncoder.matches(
                "Password@123",
                saved.getPassword())).isTrue();
    }

    @Test
    void registerStudent_duplicateEmailThrowsConflict() {

        addStudent("S0001", "Alice", "alice@campus.edu", "CSE", 2);
        addStudent("S0002", "Alice Two", "alice@campus.edu", "CSE", 2);

        userService.registerStudent(
                "S0001",
                "alice@campus.edu",
                "Password@123"
        );

        assertThatThrownBy(() ->
                userService.registerStudent(
                        "S0002",
                        "alice@campus.edu",
                        "Password@123"
                ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex ->
                        assertThat(((ResponseStatusException) ex).getStatusCode())
                                .isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void updateProfile_updatesAllowedFields() {

        addStudent("S0001", "Alice", "alice@campus.edu", "ECE", 1);

        userService.registerStudent(
                "S0001",
                "alice@campus.edu",
                "Password@123"
        );

        UserProfileResponse response = userService.updateProfile(
                "alice@campus.edu",
                new UpdateProfileRequest("New Name", "CSE", 3)
        );

        assertThat(response.name()).isEqualTo("New Name");
        assertThat(response.department()).isEqualTo("CSE");
        assertThat(response.year()).isEqualTo(3);
        assertThat(response.role()).isEqualTo(Role.STUDENT);
    }

    @Test
    void changePassword_verifiesCurrentPasswordAndEncodesNewPassword() {

        addStudent("S0001", "Alice", "alice@campus.edu", "CSE", 2);

        User user = userService.registerStudent(
                "S0001",
                "alice@campus.edu",
                "OldPass@123"
        );

        userService.changePassword(
                "alice@campus.edu",
                new ChangePasswordRequest(
                        "OldPass@123",
                        "NewPass@123"
                )
        );

        assertThat(passwordEncoder.matches(
                "NewPass@123",
                user.getPassword())).isTrue();
    }

    @Test
    void changePassword_wrongCurrentPasswordThrowsBadRequest() {

        addStudent("S0001", "Alice", "alice@campus.edu", "CSE", 2);

        userService.registerStudent(
                "S0001",
                "alice@campus.edu",
                "OldPass@123"
        );

        assertThatThrownBy(() ->
                userService.changePassword(
                        "alice@campus.edu",
                        new ChangePasswordRequest(
                                "WrongPass",
                                "NewPass@123"
                        )
                ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex ->
                        assertThat(((ResponseStatusException) ex).getStatusCode())
                                .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void getAllUsers_mapsAllUsers() {

        addStudent("S0001", "Alice", "alice@campus.edu", "CSE", 2);

        userService.registerStudent(
                "S0001",
                "alice@campus.edu",
                "OldPass@123"
        );

        List<UserProfileResponse> users = userService.getAllUsers();

        assertThat(users).hasSize(1);
        assertThat(users.get(0).email()).isEqualTo("alice@campus.edu");
        assertThat(users.get(0).role()).isEqualTo(Role.STUDENT);
    }
}
