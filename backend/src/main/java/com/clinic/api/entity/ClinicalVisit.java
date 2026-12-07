package com.clinic.api.entity;

import java.util.UUID;

public record ClinicalVisit(
    UUID id,
    UUID appointmentId,
    UUID patientId,
    String status,
    String routedTo,
    String diagnosis,
    String treatment
) {}
