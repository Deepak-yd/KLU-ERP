package com.nexus.backend.academic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SemesterCourseOfferingRepository extends JpaRepository<SemesterCourseOffering, Long> {
    List<SemesterCourseOffering> findBySemesterIgnoreCaseAndActiveTrueOrderByCourseCodeAsc(String semester);
    Optional<SemesterCourseOffering> findBySemesterIgnoreCaseAndCourseCodeIgnoreCase(String semester, String courseCode);
}
