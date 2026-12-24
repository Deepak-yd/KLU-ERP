package com.nexus.backend.repository;

import com.nexus.backend.model.Subject;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
    List<Subject> findByCourseId(Long courseId);

    @Transactional
    void deleteByCourseId(Long courseId);
}
