package com.clinic.api.entity;

import java.util.UUID;

public record DentalExamination(UUID id, UUID visitId, String remarks) {}
