package com.clinic.api;

public record BookingResult(
    String externalRequestId,
    String visitorType,
    String name,
    String serviceType,
    String concern,
    String status,
    String submittedAt
) {}
