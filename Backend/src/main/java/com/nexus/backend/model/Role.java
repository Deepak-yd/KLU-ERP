package com.nexus.backend.model;

public enum Role {
    ADMIN,
    STUDENT,
    FACULTY,
    WARDEN;

    public boolean isAdmin() {
        return this == ADMIN;
    }

    public boolean isSystemAdmin() {
        return this == ADMIN;
    }
}
