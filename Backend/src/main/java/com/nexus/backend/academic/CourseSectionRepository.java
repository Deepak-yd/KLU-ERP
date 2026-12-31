package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseSectionRepository extends JpaRepository<CourseSection, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select s from CourseSection s where upper(s.semester)=upper(:semester) and upper(s.courseCode)=upper(:code) and upper(s.sectionCode)=upper(:section)")
    Optional<CourseSection> lockSection(@org.springframework.data.repository.query.Param("semester") String semester,
        @org.springframework.data.repository.query.Param("code") String code,
        @org.springframework.data.repository.query.Param("section") String section);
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
