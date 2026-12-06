package com.clinic.api;

import java.util.Map;

/** Synthetic-only request/queue item returned to the local clinician dashboard. */
public record DemoClinicRequest(
    String id,
    String externalRequestId,
    String visitorType,
    String name,
    String studentId,
    String course,
    String year,
    String department,
    String guestRelation,
    String serviceType,
    String concern,
    String details,
    String submittedAt,
    String remarks,
    Map<String, String> preConsultation,
    String assignedDate,
    String assignedTime
) {}
