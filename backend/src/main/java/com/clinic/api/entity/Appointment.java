package com.clinic.api.entity;

import java.util.UUID;

public record Appointment(UUID id, UUID requestId, String status, String remarks) {}
