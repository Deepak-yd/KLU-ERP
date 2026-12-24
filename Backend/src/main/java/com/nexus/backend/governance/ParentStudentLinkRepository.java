package com.nexus.backend.governance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParentStudentLinkRepository extends JpaRepository<ParentStudentLink, Long> {
    List<ParentStudentLink> findByParentUsername(String parentUsername);
}
