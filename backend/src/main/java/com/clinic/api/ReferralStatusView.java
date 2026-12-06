package com.clinic.api;

public record ReferralStatusView(Referral record, String status) {
    public record Referral(String externalRequestId, String visitorType) {}
}
