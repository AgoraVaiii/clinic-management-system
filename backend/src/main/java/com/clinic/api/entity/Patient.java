package com.clinic.api.entity;

import java.time.LocalDate;
import java.util.UUID;

public record Patient(
    UUID id,
    String visitorType,
    String identifier,
    String fullName,
    String course,
    String yearLevel,
    LocalDate birthDate
) {}
