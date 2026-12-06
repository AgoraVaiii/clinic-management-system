package com.clinic.api;

public record DemoBookingResult(
    String externalRequestId,
    String visitorType,
    String name,
    String serviceType,
    String concern,
    String status,
    String submittedAt
) {}
