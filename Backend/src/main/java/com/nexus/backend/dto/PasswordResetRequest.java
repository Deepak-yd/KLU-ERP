package com.nexus.backend.dto;

import lombok.Data;

@Data
public class PasswordResetRequest {
    private String accountIdentifier;
}
