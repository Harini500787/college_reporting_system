package com.college.campusadmin.config;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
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

import com.college.campusadmin.category.Category;
import com.college.campusadmin.category.CategoryRepository;
import com.college.campusadmin.equipment.Equipment;
import com.college.campusadmin.equipment.EquipmentRepository;
import com.college.campusadmin.role.Role;
import com.college.campusadmin.role.RoleRepository;
import com.college.campusadmin.timetable.Timetable;
import com.college.campusadmin.timetable.TimetableRepository;
import com.college.campusadmin.user.User;
import com.college.campusadmin.user.UserRepository;
import com.college.campusadmin.venue.Venue;
import com.college.campusadmin.venue.VenueRepository;

/**
 * Core application configuration for authentication beans, safe defaults backfill, and environment-driven Admin bootstrap.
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
    public CommandLineRunner seedInitialData(
            RoleRepository roleRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            VenueRepository venueRepository,
            EquipmentRepository equipmentRepository,
            TimetableRepository timetableRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate,
            @Value("${app.admin.bootstrap-email:}") String bootstrapAdminEmail,
            @Value("${app.admin.bootstrap-password:}") String bootstrapAdminPassword,
            @Value("${app.admin.bootstrap-name:System Admin}") String bootstrapAdminName,
            @Value("${app.admin.bootstrap-id:ADM-001}") String bootstrapAdminId) {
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
            jdbcTemplate.update("UPDATE users SET active = true WHERE active IS NULL");
            jdbcTemplate.update(
                    "UPDATE users SET approval_status = 'APPROVED' WHERE approval_status IS NULL"
            );
            jdbcTemplate.update(
                    "UPDATE users SET account_status = CASE "
                            + "WHEN approval_status = 'PENDING' THEN 'PENDING' "
                            + "WHEN approval_status = 'REJECTED' THEN 'REJECTED' "
                            + "WHEN active = true THEN 'ACTIVE' "
                            + "ELSE 'SUSPENDED' END "
                            + "WHERE account_status IS NULL"
            );
            jdbcTemplate.update(
                    "UPDATE users SET active = false WHERE approval_status IN ('PENDING', 'REJECTED')"
            );

            Role adminRole = roleRepository.findByRoleName(Role.ADMIN)
                    .orElseThrow(() -> new IllegalStateException("ADMIN role not found"));
            jdbcTemplate.update(
                    "UPDATE users SET active = true, approval_status = 'APPROVED', account_status = 'ACTIVE' WHERE role_id = ?",
                    adminRole.getRoleId()
            );

            bootstrapFirstAdmin(
                    roleRepository,
                    userRepository,
                    passwordEncoder,
                    bootstrapAdminEmail,
                    bootstrapAdminPassword,
                    bootstrapAdminName,
                    bootstrapAdminId
            );
            seedCategories(categoryRepository);
            seedVenues(venueRepository);
            seedEquipment(equipmentRepository);
            seedTimetables(timetableRepository);
        };
    }

    private void bootstrapFirstAdmin(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            String bootstrapEmail,
            String bootstrapPassword,
            String bootstrapName,
            String bootstrapAdminId) {
        if (userRepository.countByRole_RoleName(Role.ADMIN) > 0) {
            String resolvedAdminId = (bootstrapAdminId != null && !bootstrapAdminId.isBlank())
                    ? bootstrapAdminId.trim().toUpperCase()
                    : "ADM-001";
            userRepository.findByRole_RoleNameOrderByUserIdAsc(Role.ADMIN).stream().findFirst().ifPresent(existingAdmin -> {
                boolean changed = false;
                if (existingAdmin.getAdminId() == null || existingAdmin.getAdminId().isBlank()) {
                    existingAdmin.setAdminId(resolvedAdminId);
                    changed = true;
                }
                if (!existingAdmin.isActive()
                        || !User.APPROVAL_APPROVED.equalsIgnoreCase(existingAdmin.getApprovalStatus())
                        || !User.ACCOUNT_ACTIVE.equalsIgnoreCase(existingAdmin.getAccountStatus())) {
                    existingAdmin.setActive(true);
                    existingAdmin.setApprovalStatus(User.APPROVAL_APPROVED);
                    existingAdmin.setAccountStatus(User.ACCOUNT_ACTIVE);
                    changed = true;
                }
                if (changed) {
                    userRepository.save(existingAdmin);
                }
            });
            return;
        }
        if (bootstrapEmail == null || bootstrapEmail.isBlank()
                || bootstrapPassword == null || bootstrapPassword.isBlank()) {
            return;
        }

        Role adminRole = roleRepository.findByRoleName(Role.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role not found"));

        User admin = new User();
        admin.setName(bootstrapName != null && !bootstrapName.isBlank() ? bootstrapName.trim() : "System Admin");
        admin.setEmail(bootstrapEmail.trim().toLowerCase());
        admin.setAdminId(bootstrapAdminId != null && !bootstrapAdminId.isBlank() ? bootstrapAdminId.trim().toUpperCase() : "ADM-001");
        admin.setPassword(passwordEncoder.encode(bootstrapPassword));
        admin.setDepartment("Administration");
        admin.setDesignation("System Administrator");
        admin.setActive(true);
        admin.setApprovalStatus(User.APPROVAL_APPROVED);
        admin.setAccountStatus(User.ACCOUNT_ACTIVE);
        admin.setRole(adminRole);
        userRepository.save(admin);
    }

    private void seedCategories(CategoryRepository categoryRepository) {
        if (categoryRepository.count() > 0) {
            return;
        }
        Map<String, String> defaults = Map.of(
                "Classroom", "Classroom infrastructure, projectors, desks, and boards",
                "Electrical", "Lights, fans, switches, and power supply issues",
                "Maintenance", "General building, furniture, plumbing, and repairs",
                "Cleanliness", "Sanitation, housekeeping, and waste disposal",
                "Water Supply", "Drinking water, taps, and washroom water issues",
                "Network", "Campus Wi-Fi, LAN ports, and internet connectivity",
                "Other", "Other campus facility issues"
        );
        defaults.forEach((name, desc) -> {
            Category c = new Category();
            c.setName(name);
            c.setDescription(desc);
            categoryRepository.save(c);
        });
    }

    private void seedVenues(VenueRepository venueRepository) {
        if (venueRepository.count() > 0) {
            return;
        }
        List<Venue> venues = List.of(
                createVenue("Seminar Hall", "Main Block", 200),
                createVenue("Auditorium", "Central Block", 500),
                createVenue("Conference Room", "Admin Block", 50)
        );
        venueRepository.saveAll(venues);
    }

    private Venue createVenue(String name, String building, int capacity) {
        Venue venue = new Venue();
        venue.setName(name);
        venue.setBuilding(building);
        venue.setCapacity(capacity);
        venue.setActive(true);
        return venue;
    }

    private void seedEquipment(EquipmentRepository equipmentRepository) {
        if (equipmentRepository.count() > 0) {
            return;
        }
        List<Equipment> items = List.of(
                createEquipment("Projector", 5),
                createEquipment("Microphone", 10),
                createEquipment("Speakers", 6),
                createEquipment("Sound System", 2),
                createEquipment("Whiteboard", 8)
        );
        equipmentRepository.saveAll(items);
    }

    private Equipment createEquipment(String name, int qty) {
        Equipment eq = new Equipment();
        eq.setName(name);
        eq.setTotalQuantity(qty);
        eq.setActive(true);
        return eq;
    }

    private void seedTimetables(TimetableRepository timetableRepository) {
        if (timetableRepository.count() > 0) {
            return;
        }
        LocalTime[][] slots = {
                {LocalTime.of(9, 0), LocalTime.of(10, 0)},
                {LocalTime.of(10, 0), LocalTime.of(11, 0)},
                {LocalTime.of(11, 15), LocalTime.of(12, 15)},
                {LocalTime.of(13, 0), LocalTime.of(14, 0)},
                {LocalTime.of(14, 0), LocalTime.of(15, 0)}
        };
        Map<DayOfWeek, List<String>> schedule = Map.of(
                DayOfWeek.MONDAY, List.of("Java", "DBMS", "Mathematics", "Computer Networks", "Python"),
                DayOfWeek.TUESDAY, List.of("Python", "Java", "Operating Systems", "DBMS", "Mathematics"),
                DayOfWeek.WEDNESDAY, List.of("Computer Networks", "Mathematics", "Python", "Java", "DBMS"),
                DayOfWeek.THURSDAY, List.of("DBMS", "Operating Systems", "Java", "Mathematics", "Python"),
                DayOfWeek.FRIDAY, List.of("Python", "Computer Networks", "DBMS", "Operating Systems", "Java")
        );
        String[] rooms = {"Room 201", "Room 202", "Room 204", "Lab 301", "Lab 302"};

        schedule.forEach((day, subjects) -> {
            for (int i = 0; i < subjects.size(); i++) {
                Timetable t = new Timetable();
                t.setSectionName("CSE-A");
                t.setSubjectName(subjects.get(i));
                t.setDayOfWeek(day);
                t.setStartTime(slots[i][0]);
                t.setEndTime(slots[i][1]);
                t.setRoomNumber(rooms[i]);
                timetableRepository.save(t);
            }
        });
    }
}
