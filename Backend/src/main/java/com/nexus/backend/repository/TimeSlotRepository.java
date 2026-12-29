package com.nexus.backend.repository;

import com.nexus.backend.model.TimeSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface TimeSlotRepository extends JpaRepository<TimeSlot, Long> {
    List<TimeSlot> findByStudentId(Long studentId);

    @Transactional
    void deleteByStudentId(Long studentId);
}
