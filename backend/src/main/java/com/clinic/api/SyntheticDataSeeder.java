package com.clinic.api;

import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Inserts a repeat-safe set of fictional clinic rows only when --seed-synthetic is supplied. */
@Component
public class SyntheticDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SyntheticDataSeeder.class);
    private static final int RECORD_COUNT = 1_000;
    private static final int BATCH_SIZE = 250;
    private static final String SYNTHETIC_PREFIX = "SYN-";

    private static final String[] COURSES = {
        "BS Information Technology", "BS Business Administration", "BS Nursing",
        "BS Psychology", "BS Hospitality Management", "BS Criminology"
    };
    private static final String[] FIRST_NAMES = {
        "Alex", "Jamie", "Morgan", "Taylor", "Casey", "Riley", "Jordan", "Avery"
    };
    private static final String[] LAST_NAMES = {
        "Reyes", "Santos", "Garcia", "Mendoza", "Ramos", "Flores", "Cruz", "Bautista"
    };

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;

    public SyntheticDataSeeder(JdbcTemplate jdbc, TransactionTemplate transaction) {
        this.jdbc = jdbc;
        this.transaction = transaction;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!args.containsOption("seed-synthetic")) {
            return;
        }

        Integer count = transaction.execute(status -> seedRows());
        log.info("Synthetic seed complete: {} fictional patient and visit records are available.", count);
    }

    private int seedRows() {
        List<SeedRecord> records = new ArrayList<>(RECORD_COUNT);
        Instant now = Instant.now();
        for (int i = 1; i <= RECORD_COUNT; i++) {
            String identifier = identifier(i);
            // Exercise both specialist routes. Dental requests go to dentists; all others to doctors.
            String service = i % 5 == 0 ? "Dental consultation" : "Medical consultation";
            Instant visitTime = now.minusSeconds((long) (i % 330 + 1) * 86_400L)
                .minusSeconds((long) (i % 8) * 3_600L);
            records.add(new SeedRecord(i, identifier, requestCode(i), service, Timestamp.from(visitTime)));
        }

        jdbc.batchUpdate(
            """
            INSERT INTO patients
              (identifier, visitor_type, full_name, course, year_level, department, email,
               birth_date, sex, address, blood_type, data_origin)
            VALUES (?, 'STUDENT', ?, ?, ?, 'Synthetic Test Department', ?, ?, ?,
                    'Fictional test address', 'O+', 'SYNTHETIC')
            ON CONFLICT (identifier) DO NOTHING
            """,
            records,
            BATCH_SIZE,
            (ps, row) -> bindPatient(ps, row)
        );

        // Correct records created by an earlier run if seed formatting changes.
        jdbc.update("""
            UPDATE patients
            SET year_level = CASE ((substring(identifier FROM 5)::integer - 1) % 5) + 1
                WHEN 1 THEN '1st Year'
                WHEN 2 THEN '2nd Year'
                WHEN 3 THEN '3rd Year'
                WHEN 4 THEN '4th Year'
                ELSE '5th Year'
            END
            WHERE data_origin = 'SYNTHETIC' AND identifier LIKE 'SYN-%'
            """);

        Map<String, UUID> patientIds = new HashMap<>();
        jdbc.query(
            "SELECT id, identifier FROM patients WHERE data_origin = 'SYNTHETIC' AND identifier LIKE 'SYN-%'",
            (RowCallbackHandler) rs -> patientIds.put(rs.getString("identifier"), rs.getObject("id", UUID.class))
        );

        jdbc.batchUpdate(
            """
            INSERT INTO patient_health_profiles
              (patient_id, medical_history, maintenance_medications, hospitalization_history,
               immunization, height_cm, weight_kg)
            VALUES (?, 'Fictional test history', 'None recorded in test data',
                    'None recorded in test data', 'Fictional test entry', ?, ?)
            ON CONFLICT (patient_id) DO NOTHING
            """,
            records,
            BATCH_SIZE,
            (ps, row) -> {
                ps.setObject(1, patientIds.get(row.identifier()));
                ps.setBigDecimal(2, java.math.BigDecimal.valueOf(150 + row.sequence() % 41));
                ps.setBigDecimal(3, java.math.BigDecimal.valueOf(45 + row.sequence() % 51));
            }
        );

        jdbc.batchUpdate(
            """
            INSERT INTO consultation_requests
              (tracking_code, patient_id, service_type, concern, details, status,
               submitted_at, decided_at, data_origin)
            VALUES (?, ?, ?, 'Fictional test consultation', 'Generated synthetic test details',
                    'ACCEPTED', ?, ?, 'SYNTHETIC')
            ON CONFLICT (tracking_code) DO NOTHING
            """,
            records,
            BATCH_SIZE,
            (ps, row) -> bindRequest(ps, row, patientIds)
        );

        Map<String, UUID> requestIds = new HashMap<>();
        jdbc.query(
            "SELECT id, tracking_code FROM consultation_requests WHERE data_origin = 'SYNTHETIC' AND tracking_code LIKE 'SYN-REQ-%'",
            (RowCallbackHandler) rs -> requestIds.put(rs.getString("tracking_code"), rs.getObject("id", UUID.class))
        );

        jdbc.batchUpdate(
            """
            INSERT INTO appointments (request_id, scheduled_start, status, remarks)
            VALUES (?, ?, 'COMPLETED', 'Fictional test appointment')
            ON CONFLICT (request_id) DO NOTHING
            """,
            records,
            BATCH_SIZE,
            (ps, row) -> {
                ps.setObject(1, requestIds.get(row.trackingCode()));
                ps.setTimestamp(2, row.visitTime());
            }
        );

        Map<UUID, UUID> appointmentPatientIds = new HashMap<>();
        Map<UUID, SeedRecord> recordByAppointment = new HashMap<>();
        jdbc.query(
            """
            SELECT a.id AS appointment_id, cr.tracking_code
            FROM appointments a
            JOIN consultation_requests cr ON cr.id = a.request_id
            WHERE cr.data_origin = 'SYNTHETIC' AND cr.tracking_code LIKE 'SYN-REQ-%'
            """,
            (RowCallbackHandler) rs -> {
                String code = rs.getString("tracking_code");
                int sequence = sequenceFromRequestCode(code);
                UUID appointmentId = rs.getObject("appointment_id", UUID.class);
                appointmentPatientIds.put(appointmentId, patientIds.get(identifier(sequence)));
                recordByAppointment.put(appointmentId, records.get(sequence - 1));
            }
        );

        jdbc.batchUpdate(
            """
            INSERT INTO clinical_visits
              (appointment_id, patient_id, service_type, status, routed_to,
               systolic_bp, diastolic_bp, temperature_c, height_cm, weight_kg,
               symptoms, diagnosis, treatment, clinical_notes, started_at, completed_at, data_origin)
            VALUES (?, ?, ?, 'COMPLETED', ?, ?, ?, ?, ?, ?,
                    'Fictional test symptoms', 'Fictional test assessment',
                    'Fictional test care plan', 'Synthetic record for development only', ?, ?, 'SYNTHETIC')
            ON CONFLICT (appointment_id) DO NOTHING
            """,
            new ArrayList<>(appointmentPatientIds.keySet()),
            BATCH_SIZE,
            (ps, appointmentId) -> bindVisit(ps, appointmentId, appointmentPatientIds, recordByAppointment)
        );

        Map<String, UUID> visitIds = new HashMap<>();
        jdbc.query(
            """
            SELECT cv.id, cr.tracking_code
            FROM clinical_visits cv
            JOIN appointments a ON a.id = cv.appointment_id
            JOIN consultation_requests cr ON cr.id = a.request_id
            WHERE cv.data_origin = 'SYNTHETIC' AND cr.tracking_code LIKE 'SYN-REQ-%'
            """,
            (RowCallbackHandler) rs -> visitIds.put(rs.getString("tracking_code"), rs.getObject("id", UUID.class))
        );

        List<DentalRecord> dentalRecords = new ArrayList<>();
        for (SeedRecord row : records) {
            if ("Dental consultation".equals(row.serviceType())) {
                dentalRecords.add(new DentalRecord(row, visitIds.get(row.trackingCode())));
            }
        }

        jdbc.batchUpdate(
            """
            INSERT INTO dental_examinations (visit_id, remarks, examined_at, data_origin)
            VALUES (?, 'Fictional odontogram test entry', ?, 'SYNTHETIC')
            ON CONFLICT (visit_id) DO NOTHING
            """,
            dentalRecords,
            BATCH_SIZE,
            (ps, row) -> {
                ps.setObject(1, row.visitId());
                ps.setTimestamp(2, row.record().visitTime());
            }
        );

        Map<String, UUID> dentalExamIds = new HashMap<>();
        jdbc.query(
            """
            SELECT de.id, cr.tracking_code
            FROM dental_examinations de
            JOIN clinical_visits cv ON cv.id = de.visit_id
            JOIN appointments a ON a.id = cv.appointment_id
            JOIN consultation_requests cr ON cr.id = a.request_id
            WHERE de.data_origin = 'SYNTHETIC' AND cr.tracking_code LIKE 'SYN-REQ-%'
            """,
            (RowCallbackHandler) rs -> dentalExamIds.put(rs.getString("tracking_code"), rs.getObject("id", UUID.class))
        );

        jdbc.batchUpdate(
            """
            INSERT INTO tooth_findings (dental_examination_id, tooth_number, finding, notes)
            VALUES (?, ?, 'TEST_FINDING', 'Fictional test data')
            ON CONFLICT (dental_examination_id, tooth_number) DO NOTHING
            """,
            dentalRecords,
            BATCH_SIZE,
            (ps, row) -> {
                ps.setObject(1, dentalExamIds.get(row.record().trackingCode()));
                ps.setInt(2, ((row.record().sequence() - 1) % 32) + 1);
            }
        );

        return jdbc.queryForObject(
            "SELECT count(*) FROM clinical_visits WHERE data_origin = 'SYNTHETIC'",
            Integer.class
        );
    }

    private void bindPatient(PreparedStatement ps, SeedRecord row) throws java.sql.SQLException {
        int n = row.sequence();
        String first = FIRST_NAMES[(n - 1) % FIRST_NAMES.length];
        String last = LAST_NAMES[((n - 1) / FIRST_NAMES.length) % LAST_NAMES.length];
        ps.setString(1, row.identifier());
        ps.setString(2, "Fictional Patient " + String.format("%04d", n) + " - " + first + " " + last);
        ps.setString(3, COURSES[(n - 1) % COURSES.length]);
        ps.setString(4, (((n - 1) % 5) + 1) + (n % 5 == 0 ? "th Year" : switch ((n - 1) % 5 + 1) {
            case 1 -> "st Year";
            case 2 -> "nd Year";
            case 3 -> "rd Year";
            default -> "th Year";
        }));
        ps.setString(5, "synthetic" + String.format("%04d", n) + "@example.invalid");
        ps.setObject(6, LocalDate.of(1998 + n % 10, n % 12 + 1, n % 27 + 1));
        ps.setString(7, n % 2 == 0 ? "Female" : "Male");
    }

    private void bindRequest(PreparedStatement ps, SeedRecord row, Map<String, UUID> patients) throws java.sql.SQLException {
        ps.setString(1, row.trackingCode());
        ps.setObject(2, patients.get(row.identifier()));
        ps.setString(3, row.serviceType());
        ps.setTimestamp(4, row.visitTime());
        ps.setTimestamp(5, row.visitTime());
    }

    private void bindVisit(PreparedStatement ps, UUID appointmentId, Map<UUID, UUID> patients,
                           Map<UUID, SeedRecord> records) throws java.sql.SQLException {
        SeedRecord row = records.get(appointmentId);
        int n = row.sequence();
        ps.setObject(1, appointmentId);
        ps.setObject(2, patients.get(appointmentId));
        ps.setString(3, row.serviceType());
        ps.setString(4, "Dental consultation".equals(row.serviceType()) ? "DENTIST" : "DOCTOR");
        ps.setInt(5, 110 + n % 31);
        ps.setInt(6, 70 + n % 21);
        ps.setBigDecimal(7, java.math.BigDecimal.valueOf(36.0 + (n % 11) / 10.0));
        ps.setBigDecimal(8, java.math.BigDecimal.valueOf(150 + n % 41));
        ps.setBigDecimal(9, java.math.BigDecimal.valueOf(45 + n % 51));
        ps.setTimestamp(10, row.visitTime());
        ps.setTimestamp(11, row.visitTime());
    }

    private static String identifier(int n) {
        return SYNTHETIC_PREFIX + String.format("%05d", n);
    }

    private static String requestCode(int n) {
        return "SYN-REQ-" + String.format("%05d", n);
    }

    private static int sequenceFromRequestCode(String code) {
        return Integer.parseInt(code.substring("SYN-REQ-".length()));
    }

    private record SeedRecord(int sequence, String identifier, String trackingCode,
                              String serviceType, Timestamp visitTime) {}

    private record DentalRecord(SeedRecord record, UUID visitId) {}
}
