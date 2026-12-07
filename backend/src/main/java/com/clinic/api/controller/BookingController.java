package com.clinic.api.controller;

import com.clinic.api.dto.BookingResult;
import com.clinic.api.dto.BookingSubmission;
import com.clinic.api.dto.ReferralStatusView;

import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Public patient booking and referral-status endpoints. */
@RestController
@RequestMapping("/api/demo/requests")
public class BookingController {
    private static final Logger log = LoggerFactory.getLogger(BookingController.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Set<String> VISITOR_TYPES = Set.of("STUDENT", "FACULTY", "GUEST");
    private static final Set<String> SERVICES = Set.of(
        "Medical consultation", "Dental consultation", "Medical certificate",
        "Wound dressing / injury care", "Laboratory result interpretation", "Other clinic service"
    );

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;

    public BookingController(JdbcTemplate jdbc, TransactionTemplate transaction) {
        this.jdbc = jdbc;
        this.transaction = transaction;
    }

    @PostMapping
    public ResponseEntity<?> submit(@RequestBody BookingSubmission input) {
        String error = validate(input);
        if (error != null) return ResponseEntity.badRequest().body(Map.of("error", error));
        try {
            BookingResult result = transaction.execute(status -> saveBooking(input));
            return ResponseEntity.status(HttpStatus.CREATED).body(result);
        } catch (BookingException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
        } catch (RuntimeException ex) {
            log.error("Booking save failed (visitorType={}, serviceType={})", input.visitorType(), input.serviceType(), ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", "Could not save the booking. Please try again."));
        }
    }

    @GetMapping("/{code}")
    public ResponseEntity<ReferralStatusView> status(@PathVariable String code) {
        return jdbc.query(
            """
            SELECT tracking_code, visitor_type, status
            FROM consultation_requests cr
            JOIN patients p ON p.id = cr.patient_id
            WHERE upper(cr.tracking_code) = upper(?) AND cr.data_origin = 'REAL'
            """,
            ps -> ps.setString(1, code.trim()),
            rs -> rs.next()
                ? ResponseEntity.ok(new ReferralStatusView(
                    new ReferralStatusView.Referral(
                        rs.getString("tracking_code"), titleCase(rs.getString("visitor_type"))),
                    titleCase(rs.getString("status"))))
                : ResponseEntity.notFound().build()
        );
    }

    private BookingResult saveBooking(BookingSubmission input) {
        String type = input.visitorType().trim().toUpperCase(Locale.ROOT);
        String identifier = switch (type) {
            case "STUDENT" -> clean(input.studentId());
            case "FACULTY" -> "FAC-" + clean(input.facultyId());
            default -> null;
        };
        boolean returning = Boolean.TRUE.equals(input.hasVisitedClinic());

        UUID patientId = findPatient(identifier, input.name());
        if (returning && patientId == null) throw new BookingException("No existing records found in the system.");
        if (!returning && patientId != null) {
            throw new BookingException(type.equals("GUEST")
                ? "Existing record found under this name."
                : "Existing record found under this name and ID number.");
        }

        Instant submittedAt = Instant.now();
        String trackingCode = newTrackingCode();
        if (patientId == null) {
            Map<String, String> profile = input.firstVisitProfile() == null ? Map.of() : input.firstVisitProfile();
            LocalDate birthDate = LocalDate.parse(profile.get("birthdate"));
            String year = type.equals("STUDENT") ? clean(input.year()) : null;
            String course = type.equals("STUDENT") ? clean(input.course()) : null;
            String department = type.equals("FACULTY") ? clean(input.department()) : null;
            String guestRelation = type.equals("GUEST") ? clean(input.guestRelation()) : null;
            patientId = jdbc.queryForObject(
                """
                INSERT INTO patients
                  (visitor_type, identifier, full_name, course, year_level, department, guest_relation,
                   birth_date, sex, address, blood_type, emergency_contact_name,
                   emergency_contact_relation, emergency_contact_phone, data_origin)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REAL')
                RETURNING id
                """,
                UUID.class,
                type, identifier, clean(input.name()), course, year, department, guestRelation,
                birthDate, clean(profile.get("sex")), clean(profile.get("address")), clean(profile.get("bloodType")),
                clean(input.emergencyName()), clean(input.emergencyRelation()), clean(input.emergencyMobile())
            );

            String medicalHistory = answersSummary(input.healthAnswers());
            jdbc.update(
                """
                INSERT INTO patient_health_profiles (patient_id, medical_history, immunization)
                VALUES (?, ?, ?)
                """,
                patientId, medicalHistory, clean(profile.get("immunization"))
            );
        }

        UUID requestId = jdbc.queryForObject(
            """
            INSERT INTO consultation_requests
              (tracking_code, patient_id, service_type, concern, details, status, submitted_at, data_origin)
            VALUES (?, ?, ?, ?, ?, 'PENDING', ?, 'REAL')
            RETURNING id
            """,
            UUID.class,
            trackingCode, patientId, clean(input.serviceType()), clean(input.concern()),
            clean(input.details()), Timestamp.from(submittedAt)
        );

        Map<String, String> answers = new LinkedHashMap<>();
        if (input.healthAnswers() != null) answers.putAll(input.healthAnswers());
        answers.put("hasVisitedClinic", returning ? "Yes" : "No");
        answers.put("emergencyName", clean(input.emergencyName()));
        answers.put("emergencyRelation", clean(input.emergencyRelation()));
        answers.put("emergencyAddress", clean(input.emergencyAddress()));
        answers.put("emergencyLandline", clean(input.emergencyLandline()));
        if (input.firstVisitProfile() != null) {
            answers.put("firstVisitStatus", clean(input.firstVisitProfile().get("status")));
            answers.put("firstVisitAgeAtSubmission", clean(input.firstVisitProfile().get("age")));
        }
        jdbc.batchUpdate(
            "INSERT INTO request_health_answers (request_id, question_code, answer) VALUES (?, ?, ?)",
            answers.entrySet(),
            100,
            (ps, entry) -> {
                ps.setObject(1, requestId);
                ps.setString(2, entry.getKey());
                ps.setString(3, entry.getValue());
            }
        );

        jdbc.update(
            "INSERT INTO audit_logs (action, entity_type, entity_id, summary) VALUES (?, ?, ?, ?)",
            "BOOKING_SUBMITTED", "CONSULTATION_REQUEST", requestId, trackingCode
        );

        String visitorType = titleCase(type);
        return new BookingResult(trackingCode, visitorType, clean(input.name()), clean(input.serviceType()),
            clean(input.concern()), "Pending", submittedAt.toString());
    }

    private UUID findPatient(String identifier, String fullName) {
        if (identifier != null) {
            var matches = jdbc.query(
                "SELECT id FROM patients WHERE lower(identifier) = lower(?) AND lower(full_name) = lower(?) LIMIT 1",
                (rs, row) -> rs.getObject("id", UUID.class), identifier, clean(fullName));
            return matches.isEmpty() ? null : matches.get(0);
        }
        var matches = jdbc.query(
            "SELECT id FROM patients WHERE visitor_type = 'GUEST' AND lower(full_name) = lower(?) LIMIT 1",
            (rs, row) -> rs.getObject("id", UUID.class), clean(fullName));
        return matches.isEmpty() ? null : matches.get(0);
    }

    private String validate(BookingSubmission input) {
        if (input == null) return "Booking information is required.";
        if (clean(input.name()).isEmpty() || clean(input.concern()).isEmpty() || clean(input.serviceType()).isEmpty())
            return "Please complete all required information.";
        if (!VISITOR_TYPES.contains(clean(input.visitorType()).toUpperCase(Locale.ROOT)))
            return "Select a valid applicant type.";
        if (!SERVICES.contains(clean(input.serviceType()))) return "Select a valid clinic service.";
        if (input.hasVisitedClinic() == null) return "Please confirm whether you have visited the clinic before.";
        if (clean(input.emergencyRelation()).isEmpty() || clean(input.emergencyMobile()).isEmpty())
            return "Please provide emergency contact details.";
        String type = input.visitorType().trim().toUpperCase(Locale.ROOT);
        if (type.equals("STUDENT") && !clean(input.studentId()).matches("\\d{2}-\\d{4}-\\d{3}"))
            return "Student ID must use the 2-4-3 digit format (for example, 22-1312-451).";
        if (type.equals("FACULTY") && clean(input.facultyId()).isEmpty()) return "Please provide your faculty ID.";
        if (!Boolean.TRUE.equals(input.hasVisitedClinic())) {
            Map<String, String> profile = input.firstVisitProfile();
            if (profile == null || Set.of("address", "birthdate", "age", "status", "sex", "bloodType", "immunization")
                .stream().anyMatch(key -> clean(profile.get(key)).isEmpty()))
                return "Please complete all first-visit patient information.";
            if (clean(profile.get("bloodType")).length() > 50)
                return "Blood type must be 50 characters or fewer.";
            try { LocalDate.parse(profile.get("birthdate")); }
            catch (RuntimeException ex) { return "Enter a valid birthdate."; }
        }
        if (input.name().length() > 160 || input.concern().length() > 500 || (input.details() != null && input.details().length() > 5000))
            return "Some information is too long. Please shorten it and try again.";
        return null;
    }

    private String newTrackingCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder code = new StringBuilder("CLN-");
            for (int i = 0; i < 16; i++) code.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            Integer exists = jdbc.queryForObject(
                "SELECT count(*) FROM consultation_requests WHERE tracking_code = ?", Integer.class, code.toString());
            if (exists == null || exists == 0) return code.toString();
        }
        throw new BookingException("Unable to create a unique referral code. Please try again.");
    }

    private static String answersSummary(Map<String, String> answers) {
        if (answers == null) return "No conditions reported.";
        String summary = answers.entrySet().stream()
            .filter(entry -> entry.getKey().startsWith("diagnosis") || entry.getKey().startsWith("healthQuestion"))
            .filter(entry -> "Yes".equalsIgnoreCase(entry.getValue()))
            .map(Map.Entry::getKey)
            .reduce((left, right) -> left + ", " + right)
            .orElse("No conditions reported.");
        return summary;
    }

    private static String clean(String value) { return value == null ? "" : value.trim(); }
    private static String titleCase(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    private static final class BookingException extends RuntimeException {
        BookingException(String message) { super(message); }
    }
}
