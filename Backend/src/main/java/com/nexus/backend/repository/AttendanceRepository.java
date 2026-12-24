package com.nexus.backend.repository;

import com.nexus.backend.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByStudentId(Long studentId);
    List<Attendance> findBySubjectId(Long subjectId);

    @Transactional
    void deleteByStudentId(Long studentId);
}
