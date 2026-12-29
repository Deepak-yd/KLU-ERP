package com.nexus.backend.repository;

import com.nexus.backend.model.Notification;
import com.nexus.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserOrderByIdDesc(User user);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.user = :user AND (n.read IS NULL OR n.read = false)")
    long countUnreadByUser(@Param("user") User user);
}
