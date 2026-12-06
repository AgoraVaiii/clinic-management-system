package com.clinic.api;

public record DemoReferralStatus(DemoReferral record, String status) {
    public record DemoReferral(String externalRequestId, String visitorType) {}
}
