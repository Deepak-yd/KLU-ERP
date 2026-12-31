package com.nexus.backend.admissions;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface AdmissionApplicationRepository extends JpaRepository<AdmissionApplication, Long> {
    List<AdmissionApplication> findAllByOrderByCreatedAtDesc();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from AdmissionApplication a where a.id=:id")
    Optional<AdmissionApplication> lockById(@Param("id") Long id);
    Optional<AdmissionApplication> findByRazorpayOrderId(String razorpayOrderId);
    Optional<AdmissionApplication> findTopByEnrolledStudentIdIgnoreCaseOrderByCreatedAtDesc(String enrolledStudentId);
    boolean existsByEmailIgnoreCaseAndStatusIn(String email, List<String> statuses);
}
