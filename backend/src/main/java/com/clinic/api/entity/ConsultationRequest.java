package com.clinic.api.entity;

import java.time.Instant;
import java.util.UUID;

public record ConsultationRequest(
    UUID id,
    String trackingCode,
    UUID patientId,
    String serviceType,
    String status,
    Instant submittedAt
) {}
