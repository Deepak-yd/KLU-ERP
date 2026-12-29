package com.nexus.backend.admissions;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AdmissionApplicationRepository extends JpaRepository<AdmissionApplication, Long> {
    List<AdmissionApplication> findAllByOrderByCreatedAtDesc();
    Optional<AdmissionApplication> findByRazorpayOrderId(String razorpayOrderId);
    Optional<AdmissionApplication> findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(String enrolledStudentId);
    boolean existsByEmailIgnoreCaseAndStatusIn(String email, List<String> statuses);
}
