package com.nexus.backend.repository;

import com.nexus.backend.model.CourseMaterial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseMaterialRepository extends JpaRepository<CourseMaterial, Long> {
    List<CourseMaterial> findAllByOrderByCreatedAtDesc();
    List<CourseMaterial> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<CourseMaterial> findByCourseIdInOrderByCreatedAtDesc(List<Long> courseIds);
    List<CourseMaterial> findByUploadedByIgnoreCaseOrderByCreatedAtDesc(String uploadedBy);
}
