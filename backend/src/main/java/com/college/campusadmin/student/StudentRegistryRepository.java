
package com.college.campusadmin.student;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentRegistryRepository
        extends JpaRepository<StudentRegistry, String> {

    Optional<StudentRegistry>
    findByStudentIdAndOfficialEmailAndEligibilityStatus(
        String studentId,
        String officialEmail,
        String eligibilityStatus
    );
}
