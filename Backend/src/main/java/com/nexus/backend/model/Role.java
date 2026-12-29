package com.nexus.backend.model;

public enum Role {
    ADMIN,
    STUDENT,
    FACULTY,
    WARDEN,
    ADMISSION;

    public boolean isAdmin() {
        return this == ADMIN;
    }

    public boolean isSystemAdmin() {
        return this == ADMIN;
    }
}
