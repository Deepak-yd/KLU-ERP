package com.nexus.backend.registration;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface StaffAccountRequestRepository extends JpaRepository<StaffAccountRequest,String> {
    List<StaffAccountRequest> findAllByOrderByCreatedAtDesc();
    boolean existsByOpenEmail(String email);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from StaffAccountRequest r where r.reference = :reference")
    Optional<StaffAccountRequest> lockByReference(@Param("reference") String reference);
}
