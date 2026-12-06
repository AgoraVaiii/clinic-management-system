package com.clinic.api;

import java.math.BigDecimal;

/** Read-only API representation of a fictional database visit. */
public record DemoMedicalRecord(
    String id,
    String studentId,
    String name,
    String course,
    String year,
    String date,
    String time,
    String bp,
    String temperature,
    String height,
    String weight,
    String purpose,
    String service
) {}
