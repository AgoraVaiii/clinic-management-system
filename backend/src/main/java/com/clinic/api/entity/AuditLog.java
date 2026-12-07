package com.clinic.api.entity;

import java.time.Instant;
import java.util.UUID;

public record AuditLog(
    Long id,
    UUID actorId,
    String action,
    String entityType,
    UUID entityId,
    String summary,
    Instant createdAt
) {}
