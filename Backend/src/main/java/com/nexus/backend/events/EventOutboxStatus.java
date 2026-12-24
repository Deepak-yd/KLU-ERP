package com.nexus.backend.events;

public enum EventOutboxStatus {
    PENDING,
    PROCESSED,
    FAILED_RETRY,
    DEAD_LETTER
}
