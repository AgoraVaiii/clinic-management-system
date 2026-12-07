package com.clinic.api.dto;

import java.util.UUID;

public record StaffAccountView(
    UUID id,
    String username,
    String name,
    String role,
    boolean active,
    boolean mustChangePassword
) {}
