package com.clinic.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class GuestBookingIntegrationTests extends IntegrationTestSupport {
  @Test
  void identicalGuestNamesCreateIndependentPatients() throws Exception {
    MvcResult first = submitGuest("Myra Abaila", false, null);
    MvcResult second = submitGuest("Myra Abaila", false, null);

    assertThat(first.getResponse().getStatus()).isEqualTo(201);
    assertThat(second.getResponse().getStatus()).isEqualTo(201);

    String firstPatientId = JsonPath.read(body(first), "$.patientId");
    String secondPatientId = JsonPath.read(body(second), "$.patientId");
    String firstGuestId = JsonPath.read(body(first), "$.patientIdentifier");
    String secondGuestId = JsonPath.read(body(second), "$.patientIdentifier");

    assertThat(firstPatientId).isNotEqualTo(secondPatientId);
    assertThat(firstGuestId).startsWith("GST-").isNotEqualTo(secondGuestId);
  }

  @Test
  void returningGuestReusesPatientUuidAndRejectsInvalidIdentity() throws Exception {
    MvcResult first = submitGuest("Myra Abaila", false, null);
    assertThat(first.getResponse().getStatus()).isEqualTo(201);
    String originalPatientId = JsonPath.read(body(first), "$.patientId");
    String guestIdentifier = JsonPath.read(body(first), "$.patientIdentifier");

    MvcResult returning = submitGuest("Myra Abaila", true, guestIdentifier);
    assertThat(returning.getResponse().getStatus()).isEqualTo(201);
    assertThat((String) JsonPath.read(body(returning), "$.patientId"))
        .isEqualTo(originalPatientId);

    MvcResult invalid = submitGuest("Myra Abaila", true, "GST-NOTREAL");
    assertThat(invalid.getResponse().getStatus()).isEqualTo(400);
  }

  private MvcResult submitGuest(String name, boolean returning, String guestIdentifier)
      throws Exception {
    String payload =
        """
        {
          "visitorType":"GUEST",
          "name":"%s",
          "guestIdentifier":"%s",
          "guestRelation":"Family Relative",
          "hasVisitedClinic":%s,
          "emergencyName":"Emergency Contact",
          "emergencyRelation":"Parent / Guardian",
          "emergencyMobile":"09123456789",
          "serviceType":"Medical consultation",
          "concern":"Test concern",
          "details":"Test details",
          "healthAnswers":{"diagnosis1":"No"}%s
        }
        """.formatted(
            name,
            guestIdentifier == null ? "" : guestIdentifier,
            returning,
            returning
                ? ""
                : """
                  ,"firstVisitProfile":{
                    "address":"Test Address",
                    "birthdate":"2000-01-01",
                    "age":"26",
                    "status":"Single",
                    "sex":"Female",
                    "bloodType":"O",
                    "immunization":"None"
                  }
                  """);
    return mvc.perform(
            post("/api/demo/requests")
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
        .andReturn();
  }
}
