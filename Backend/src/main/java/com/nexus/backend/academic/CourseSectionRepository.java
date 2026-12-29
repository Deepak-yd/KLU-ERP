package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseSectionRepository extends JpaRepository<CourseSection, Long> {
    List<CourseSection> findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndActiveTrueOrderBySectionCodeAsc(
            String semester,
            String courseCode
    );
    List<CourseSection> findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAscSectionCodeAsc(String semester);
    List<CourseSection> findByActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc();
    List<CourseSection> findByFacultyUsernameIgnoreCaseAndActiveTrueOrderBySemesterAscCourseCodeAscSectionCodeAsc(
            String facultyUsername
    );
    Optional<CourseSection> findBySemesterIgnoreCaseAndCourseCodeIgnoreCaseAndSectionCodeIgnoreCase(
            String semester,
            String courseCode,
            String sectionCode
    );
}
