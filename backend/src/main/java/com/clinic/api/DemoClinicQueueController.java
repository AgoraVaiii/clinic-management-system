package com.clinic.api;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Local demonstration workflow endpoints. Every write checks SYNTHETIC origin. */
@RestController
@RequestMapping("/api/demo/clinic-requests")
public class DemoClinicQueueController {
    private static final ZoneId CLINIC_ZONE = ZoneId.of("Asia/Manila");
    private static final Pattern NUMBER = Pattern.compile("-?\\d+(?:\\.\\d+)?");
    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaction;

    public DemoClinicQueueController(JdbcTemplate jdbc, TransactionTemplate transaction) {
        this.jdbc = jdbc;
        this.transaction = transaction;
    }

    @GetMapping
    public Map<String, List<DemoClinicRequest>> getQueue() {
        List<DemoClinicRequest> pending = loadRequests("PENDING");
        List<DemoClinicRequest> accepted = jdbc.query(
            """
            SELECT cr.id::text AS id, cr.tracking_code, p.visitor_type, p.full_name, p.identifier,
                   p.course, p.year_level, p.department, p.guest_relation, cr.service_type,
                   cr.concern, cr.details, cr.submitted_at, a.remarks,
                   a.scheduled_start AT TIME ZONE 'Asia/Manila' AS assigned_start
            FROM consultation_requests cr
            JOIN patients p ON p.id = cr.patient_id
            JOIN appointments a ON a.request_id = cr.id AND a.status = 'SCHEDULED'
            WHERE cr.status = 'ACCEPTED' AND cr.data_origin = 'SYNTHETIC' AND p.data_origin = 'SYNTHETIC'
              AND NOT EXISTS (SELECT 1 FROM clinical_visits cv WHERE cv.appointment_id = a.id)
            ORDER BY cr.submitted_at DESC
            """,
            (rs, row) -> mapRequest(rs.getString("id"), rs.getString("tracking_code"),
                rs.getString("visitor_type"), rs.getString("full_name"), rs.getString("identifier"),
                rs.getString("course"), rs.getString("year_level"), rs.getString("department"),
                rs.getString("guest_relation"), rs.getString("service_type"), rs.getString("concern"),
                rs.getString("details"), rs.getTimestamp("submitted_at"), rs.getString("remarks"),
                rs.getTimestamp("assigned_start"))
        );
        return Map.of("requests", pending, "queue", enrichAnswers(accepted));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<?> accept(@PathVariable UUID id, @RequestBody(required = false) Map<String, String> body) {
        String remarks = clean(body == null ? null : body.get("remarks"));
        try {
            DemoClinicRequest accepted = transaction.execute(status -> {
                int changed = jdbc.update("UPDATE consultation_requests SET status='ACCEPTED', decided_at=now() " +
                    "WHERE id=? AND status='PENDING' AND data_origin='SYNTHETIC'", id);
                if (changed == 0) throw new QueueActionException("This request is no longer pending or is not fictional demo data.");
                jdbc.update("INSERT INTO appointments(request_id, scheduled_start, status, remarks) VALUES (?, NULL, 'SCHEDULED', ?)", id, remarks);
                audit("REQUEST_ACCEPTED", id, "Synthetic request accepted");
                return findById(id);
            });
            return ResponseEntity.ok(accepted);
        } catch (QueueActionException ex) { return bad(ex.getMessage()); }
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<?> decline(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String reason = clean(body == null ? null : body.get("reason"));
        if (reason.isEmpty()) return bad("A decline reason is required.");
        int changed = jdbc.update("UPDATE consultation_requests SET status='DECLINED', decision_reason=?, decided_at=now() " +
            "WHERE id=? AND status='PENDING' AND data_origin='SYNTHETIC'", reason, id);
        if (changed == 0) return bad("This request is no longer pending or is not fictional demo data.");
        audit("REQUEST_DECLINED", id, "Synthetic request declined");
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping("/{id}/schedule")
    public ResponseEntity<?> schedule(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        try {
            LocalDateTime local = LocalDateTime.parse(clean(body.get("date")) + "T" + clean(body.get("time")));
            if (!local.atZone(CLINIC_ZONE).isAfter(LocalDateTime.now(CLINIC_ZONE).atZone(CLINIC_ZONE)))
                return bad("Choose a future date and time.");
            int changed = jdbc.update("UPDATE appointments a SET scheduled_start=?, remarks=?, updated_at=now() " +
                "FROM consultation_requests cr WHERE a.request_id=cr.id AND cr.id=? AND cr.status='ACCEPTED' " +
                "AND cr.data_origin='SYNTHETIC' AND a.status='SCHEDULED'",
                Timestamp.from(local.atZone(CLINIC_ZONE).toInstant()), clean(body.get("remarks")), id);
            if (changed == 0) return bad("Accept this fictional request before scheduling it.");
            audit("APPOINTMENT_SCHEDULED", id, "Synthetic appointment scheduled for " + local);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (RuntimeException ex) { return bad("Enter a valid date and time."); }
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String reason = clean(body.get("reason"));
        if (reason.isEmpty()) return bad("A cancellation reason is required.");
        int changed = jdbc.update("UPDATE appointments a SET status='CANCELLED', remarks=?, updated_at=now() " +
            "FROM consultation_requests cr WHERE a.request_id=cr.id AND cr.id=? AND cr.status='ACCEPTED' " +
            "AND cr.data_origin='SYNTHETIC' AND a.status='SCHEDULED'", reason, id);
        if (changed == 0) return bad("This appointment is no longer active.");
        jdbc.update("UPDATE consultation_requests SET status='CANCELLED' WHERE id=? AND data_origin='SYNTHETIC'", id);
        audit("APPOINTMENT_CANCELLED", id, "Synthetic appointment cancelled");
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping("/{id}/complete-intake")
    public ResponseEntity<?> completeIntake(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        try {
            String bp = clean(body.get("bp"));
            String[] bpParts = bp.split("/", -1);
            if (bpParts.length != 2) return bad("Enter blood pressure as systolic/diastolic, for example 120/80.");
            int systolic = Integer.parseInt(bpParts[0].trim()), diastolic = Integer.parseInt(bpParts[1].trim());
            BigDecimal temp = decimal(body.get("temperature")), height = decimal(body.get("height")), weight = decimal(body.get("weight"));
            Integer pulse = integer(body.get("pr")), respiration = integer(body.get("rr"));
            if (systolic < 60 || systolic > 250 || diastolic < 30 || diastolic > 160 || systolic <= diastolic ||
                temp == null || temp.compareTo(new BigDecimal("30")) < 0 || temp.compareTo(new BigDecimal("45")) > 0 ||
                height == null || height.compareTo(new BigDecimal("50")) < 0 || height.compareTo(new BigDecimal("250")) > 0 ||
                weight == null || weight.compareTo(new BigDecimal("2")) < 0 || weight.compareTo(new BigDecimal("400")) > 0)
                return bad("Check the blood pressure, temperature, height, and weight values.");
            return transaction.execute(status -> {
                Map<String,Object> target = jdbc.queryForMap("SELECT a.id appointment_id, a.scheduled_start, cr.patient_id, cr.service_type " +
                    "FROM appointments a JOIN consultation_requests cr ON cr.id=a.request_id JOIN patients p ON p.id=cr.patient_id " +
                    "WHERE cr.id=? AND cr.status='ACCEPTED' AND cr.data_origin='SYNTHETIC' AND p.data_origin='SYNTHETIC' " +
                    "AND a.status='SCHEDULED' AND a.scheduled_start IS NOT NULL AND NOT EXISTS " +
                    "(SELECT 1 FROM clinical_visits v WHERE v.appointment_id=a.id)", id);
                String service = (String) target.get("service_type");
                boolean dental = "dental consultation".equalsIgnoreCase(service.trim());
                String route = dental ? "DENTIST" : "DOCTOR", visitStatus = dental ? "AWAITING_DENTIST" : "AWAITING_DOCTOR";
                UUID visitId = UUID.randomUUID();
                jdbc.update("INSERT INTO clinical_visits(id, appointment_id, patient_id, service_type, status, routed_to, " +
                    "systolic_bp, diastolic_bp, pulse_rate, respiratory_rate, temperature_c, height_cm, weight_kg, symptoms, clinical_notes, started_at, data_origin) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SYNTHETIC')", visitId, target.get("appointment_id"),
                    target.get("patient_id"), service, visitStatus, route, systolic, diastolic, pulse, respiration, temp, height, weight,
                    clean(body.get("purpose")), clean(body.get("remarks")), target.get("scheduled_start"));
                jdbc.update("UPDATE appointments SET status='COMPLETED', updated_at=now() WHERE id=?", target.get("appointment_id"));
                audit("CLINICIAN_INTAKE_COMPLETED", id, "Synthetic intake routed to " + route);
                return ResponseEntity.ok(Map.of("ok", true, "visitId", visitId.toString(), "routedTo", route, "status", visitStatus));
            });
        } catch (RuntimeException ex) { return bad("Could not save intake. Verify the appointment and all vital measurements."); }
    }

    @GetMapping("/specialist-queue")
    public ResponseEntity<?> specialistQueue(@RequestParam String role) {
        String route = role.trim().toUpperCase(Locale.ROOT);
        if (!route.equals("DOCTOR") && !route.equals("DENTIST")) return bad("Role must be DOCTOR or DENTIST.");
        List<Map<String,Object>> rows = jdbc.query("""
            SELECT cv.id::text visit_id, p.identifier, p.full_name, p.course, p.year_level, cr.tracking_code,
                   cr.concern, cr.service_type, cv.systolic_bp, cv.diastolic_bp, cv.pulse_rate, cv.respiratory_rate,
                   cv.temperature_c, cv.height_cm, cv.weight_kg, cv.symptoms, cv.diagnosis, cv.treatment,
                   cv.clinical_notes, cv.started_at AT TIME ZONE 'Asia/Manila' AS local_start
            FROM clinical_visits cv JOIN patients p ON p.id=cv.patient_id
            JOIN appointments a ON a.id=cv.appointment_id JOIN consultation_requests cr ON cr.id=a.request_id
            WHERE cv.status=? AND cv.routed_to=? AND cv.data_origin='SYNTHETIC' AND p.data_origin='SYNTHETIC'
            ORDER BY cv.started_at
            """, (rs, row) -> {
                Map<String,Object> item = new LinkedHashMap<>();
                item.put("id", rs.getString("visit_id")); item.put("visitId", rs.getString("visit_id"));
                item.put("studentId", rs.getString("identifier")); item.put("name", rs.getString("full_name"));
                item.put("course", rs.getString("course")); item.put("year", rs.getString("year_level"));
                item.put("externalRequestId", rs.getString("tracking_code")); item.put("concern", rs.getString("concern"));
                item.put("serviceType", rs.getString("service_type")); item.put("status", "Awaiting " + route.toLowerCase(Locale.ROOT));
                item.put("purpose", rs.getString("symptoms")); item.put("date", rs.getTimestamp("local_start").toLocalDateTime().toLocalDate().toString());
                item.put("time", rs.getTimestamp("local_start").toLocalDateTime().toLocalTime().toString().substring(0,5));
                item.put("bp", rs.getInt("systolic_bp") + "/" + rs.getInt("diastolic_bp"));
                item.put("pr", rs.getObject("pulse_rate") == null ? "" : rs.getInt("pulse_rate") + " bpm");
                item.put("rr", rs.getObject("respiratory_rate") == null ? "" : String.valueOf(rs.getInt("respiratory_rate")));
                item.put("temperature", rs.getBigDecimal("temperature_c") + " °C"); item.put("height", rs.getBigDecimal("height_cm") + " cm");
                item.put("weight", rs.getBigDecimal("weight_kg") + " kg"); item.put("subjective", rs.getString("symptoms"));
                item.put("diagnosis", rs.getString("diagnosis")); item.put("treatmentManagement", rs.getString("treatment"));
                item.put("remarks", rs.getString("clinical_notes")); item.put("nod", ""); item.put("physician", "");
                return item;
            }, route.equals("DOCTOR") ? "AWAITING_DOCTOR" : "AWAITING_DENTIST", route);
        return ResponseEntity.ok(Map.of("consultations", rows));
    }

    @PostMapping("/specialist-queue/{visitId}/complete-doctor")
    public ResponseEntity<?> completeDoctor(@PathVariable UUID visitId, @RequestBody Map<String,String> body) {
        return completeSpecialist(visitId, body, "DOCTOR");
    }

    @PostMapping("/specialist-queue/{visitId}/complete-dentist")
    public ResponseEntity<?> completeDentist(@PathVariable UUID visitId, @RequestBody Map<String,Object> body) {
        try {
            @SuppressWarnings("unchecked") List<Object> raw = (List<Object>) body.getOrDefault("teeth", List.of());
            List<Integer> teeth = new ArrayList<>();
            for (Object item : raw) { int n = Integer.parseInt(String.valueOf(item)); if (n < 1 || n > 32 || teeth.contains(n)) return bad("Tooth numbers must be unique values from 1 to 32."); teeth.add(n); }
            return transaction.execute(status -> {
                Map<String,Object> visit = jdbc.queryForMap("SELECT id, status FROM clinical_visits WHERE id=? AND data_origin='SYNTHETIC' AND routed_to='DENTIST'", visitId);
                if (!"AWAITING_DENTIST".equals(visit.get("status"))) return bad("This visit is no longer waiting for the dentist.");
                UUID examId = UUID.randomUUID();
                jdbc.update("INSERT INTO dental_examinations(id, visit_id, remarks, data_origin) VALUES (?, ?, ?, 'SYNTHETIC')", examId, visitId, clean(String.valueOf(body.getOrDefault("remarks", ""))));
                for (Integer tooth : teeth) jdbc.update("INSERT INTO tooth_findings(dental_examination_id, tooth_number, finding) VALUES (?, ?, 'MARKED')", examId, tooth);
                jdbc.update("UPDATE clinical_visits SET status='COMPLETED', completed_at=now() WHERE id=?", visitId);
                audit("DENTAL_EXAMINATION_COMPLETED", visitId, "Synthetic dental examination saved; teeth " + teeth);
                return ResponseEntity.ok(Map.of("ok", true, "examinationId", examId.toString()));
            });
        } catch (RuntimeException ex) { return bad("Could not save dental examination. Refresh the dentist queue and try again."); }
    }

    private ResponseEntity<?> completeSpecialist(UUID visitId, Map<String,String> body, String role) {
        String diagnosis = clean(body.get("diagnosis")), treatment = clean(body.get("treatmentManagement"));
        if (diagnosis.isEmpty()) return bad("Enter a diagnosis before completing the consultation.");
        int changed = jdbc.update("UPDATE clinical_visits SET diagnosis=?, treatment=?, clinical_notes=concat_ws(E'\\n', NULLIF(clinical_notes,''), NULLIF(?,'')), " +
            "status='COMPLETED', completed_at=now() WHERE id=? AND routed_to=? AND status=? AND data_origin='SYNTHETIC'",
            diagnosis, treatment, clean(body.get("remarks")), visitId, role, role.equals("DOCTOR") ? "AWAITING_DOCTOR" : "AWAITING_DENTIST");
        if (changed == 0) return bad("This visit is no longer waiting for this specialist.");
        audit(role + "_CONSULTATION_COMPLETED", visitId, "Synthetic specialist consultation completed");
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private List<DemoClinicRequest> loadRequests(String status) {
        List<DemoClinicRequest> items = jdbc.query("""
            SELECT cr.id::text id, cr.tracking_code, p.visitor_type, p.full_name, p.identifier, p.course,
                   p.year_level, p.department, p.guest_relation, cr.service_type, cr.concern, cr.details,
                   cr.submitted_at, cr.decision_reason
            FROM consultation_requests cr JOIN patients p ON p.id=cr.patient_id
            WHERE cr.status=? AND cr.data_origin='SYNTHETIC' AND p.data_origin='SYNTHETIC'
            ORDER BY cr.submitted_at DESC
            """, (rs, row) -> mapRequest(rs.getString("id"), rs.getString("tracking_code"), rs.getString("visitor_type"),
                rs.getString("full_name"), rs.getString("identifier"), rs.getString("course"), rs.getString("year_level"),
                rs.getString("department"), rs.getString("guest_relation"), rs.getString("service_type"), rs.getString("concern"),
                rs.getString("details"), rs.getTimestamp("submitted_at"), rs.getString("decision_reason"), null), status);
        return enrichAnswers(items);
    }

    private List<DemoClinicRequest> enrichAnswers(List<DemoClinicRequest> items) {
        if (items.isEmpty()) return items;
        List<UUID> requestIds = items.stream().map(item -> UUID.fromString(item.id())).toList();
        Map<UUID,Map<String,String>> answersByRequest = new LinkedHashMap<>();
        String placeholders = String.join(",", Collections.nCopies(requestIds.size(), "?"));
        jdbc.query("SELECT request_id, question_code, answer FROM request_health_answers WHERE request_id IN (" + placeholders + ")",
            (RowCallbackHandler) rs -> answersByRequest.computeIfAbsent(rs.getObject("request_id", UUID.class), ignored -> new LinkedHashMap<>())
                .put(rs.getString("question_code"), rs.getString("answer")), requestIds.toArray());
        return items.stream().map(item -> {
            return new DemoClinicRequest(item.id(), item.externalRequestId(), item.visitorType(), item.name(), item.studentId(),
                item.course(), item.year(), item.department(), item.guestRelation(), item.serviceType(), item.concern(), item.details(),
                item.submittedAt(), item.remarks(), answersByRequest.getOrDefault(UUID.fromString(item.id()), Map.of()), item.assignedDate(), item.assignedTime());
        }).toList();
    }

    private DemoClinicRequest findById(UUID id) {
        return jdbc.queryForObject("""
            SELECT cr.id::text id, cr.tracking_code, p.visitor_type, p.full_name, p.identifier, p.course,
                   p.year_level, p.department, p.guest_relation, cr.service_type, cr.concern, cr.details,
                   cr.submitted_at, a.remarks, a.scheduled_start AT TIME ZONE 'Asia/Manila' AS assigned_start
            FROM consultation_requests cr JOIN patients p ON p.id=cr.patient_id JOIN appointments a ON a.request_id=cr.id
            WHERE cr.id=? AND cr.data_origin='SYNTHETIC'
            """, (rs, row) -> mapRequest(rs.getString("id"), rs.getString("tracking_code"), rs.getString("visitor_type"),
                rs.getString("full_name"), rs.getString("identifier"), rs.getString("course"), rs.getString("year_level"),
                rs.getString("department"), rs.getString("guest_relation"), rs.getString("service_type"), rs.getString("concern"),
                rs.getString("details"), rs.getTimestamp("submitted_at"), rs.getString("remarks"), rs.getTimestamp("assigned_start")), id);
    }

    private static DemoClinicRequest mapRequest(String id, String code, String type, String name, String identifier,
            String course, String year, String department, String relation, String service, String concern, String details,
            Timestamp submittedAt, String remarks, Timestamp assignedStart) {
        String display = type.toLowerCase(Locale.ROOT);
        display = Character.toUpperCase(display.charAt(0)) + display.substring(1);
        LocalDateTime assigned = assignedStart == null ? null : assignedStart.toLocalDateTime();
        return new DemoClinicRequest(id, code, display, name, identifier == null || identifier.isBlank() ? code : identifier,
            course == null ? "" : course, year == null ? "" : year, department == null ? "" : department,
            relation == null ? "" : relation, service, concern, details == null ? "" : details,
            submittedAt.toInstant().toString(), remarks == null ? "" : remarks, Map.of(),
            assigned == null ? "" : assigned.toLocalDate().toString(), assigned == null ? "" : assigned.toLocalTime().toString().substring(0,5));
    }

    private void audit(String action, UUID id, String summary) {
        jdbc.update("INSERT INTO audit_logs(action, entity_type, entity_id, summary) VALUES (?, 'CLINIC_WORKFLOW', ?, ?)", action, id, summary);
    }
    private static BigDecimal decimal(String raw) { Matcher m = NUMBER.matcher(clean(raw)); return m.find() ? new BigDecimal(m.group()) : null; }
    private static Integer integer(String raw) { BigDecimal value = decimal(raw); return value == null ? null : value.intValue(); }
    private static String clean(String value) { return value == null ? "" : value.trim(); }
    private static ResponseEntity<Map<String,String>> bad(String message) { return ResponseEntity.badRequest().body(Map.of("error", message)); }
    private static final class QueueActionException extends RuntimeException { QueueActionException(String message) { super(message); } }
}
