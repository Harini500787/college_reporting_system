package com.college.campusadmin.user;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * JPA repository for managing {@link User} entities.
 */
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByAdminIdIgnoreCase(String adminId);

    boolean existsByEmail(String email);

    boolean existsByRegisterNumber(String registerNumber);

    boolean existsByStaffId(String staffId);

    boolean existsByAdminId(String adminId);

    List<User> findAllByOrderByUserIdAsc();

    List<User> findByRole_RoleNameOrderByUserIdAsc(String roleName);

    List<User> findByRole_RoleNameOrderByCreatedAtDesc(String roleName);

    long countByRole_RoleName(String roleName);
}
