package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRegistrationRepository extends JpaRepository<CourseRegistration, Long> {
    List<CourseRegistration> findByStudentUsernameOrderByCreatedAtDesc(String studentUsername);
    List<CourseRegistration> findByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseOrderByCreatedAtDesc(
            String studentUsername,
            String semester
    );
    boolean existsByStudentUsernameIgnoreCaseAndSemesterIgnoreCaseAndCourseCodeIgnoreCase(
            String studentUsername,
            String semester,
            String courseCode
    );
    long countBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCaseAndStatusIn(
            String semester, String courseCode, String sectionCode, List<String> statuses);
    List<CourseRegistration> findByStatusInOrderByCreatedAtDesc(List<String> statuses);
}
