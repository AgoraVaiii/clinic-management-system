package com.clinic.api;

import java.util.Map;

/** Payload for fictional patient bookings during local integration. */
public record DemoBookingSubmission(
    String visitorType,
    String name,
    String studentId,
    String facultyId,
    String course,
    String year,
    String department,
    String guestRelation,
    Boolean hasVisitedClinic,
    Map<String, String> firstVisitProfile,
    Map<String, String> healthAnswers,
    String emergencyName,
    String emergencyRelation,
    String emergencyAddress,
    String emergencyLandline,
    String emergencyMobile,
    String serviceType,
    String concern,
    String details
) {}
