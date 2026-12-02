package com.clinic.api;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
@Service
public class DemoRecordService {
    private static final List<String> COURSES = List.of(
        "BS Information Technology", "BS Nursing", "BS Psychology",
        "BS Business Administration", "BS Hospitality Management", "BS Education"
    );
    private static final List<String> YEARS = List.of("1st Year", "2nd Year", "3rd Year", "4th Year");
    private static final List<String> PURPOSES = List.of(
        "General checkup", "Dental screening", "Follow-up visit", "Health assessment", "Vision screening"
    );
    private static final int[] SYSTOLIC = {108, 112, 116, 120, 124};
    private static final int[] DIASTOLIC = {68, 72, 76, 80, 82};
    private final ObjectMapper mapper;
    private final boolean enabled;
    public DemoRecordService(ObjectMapper mapper, @Value("${app.demo-data.enabled:true}") boolean enabled) {
        this.mapper = mapper;
        this.enabled = enabled;
    }
    public boolean isEnabled() { return enabled; }

    /** Replaces prior TEST-* rows with exactly 1,000 clearly fictional records. */
    public JsonNode replaceWithFictionalRecords(JsonNode current) {
        ObjectNode state = current.isObject() ? (ObjectNode) current.deepCopy() : mapper.createObjectNode();
        ArrayNode records = mapper.createArrayNode();
        JsonNode oldRecords = state.path("medicalRecords");
        if (oldRecords.isArray()) oldRecords.forEach(row -> {
            if (!row.path("testData").asBoolean(false)) records.add(row);
        });
        LocalDate start = LocalDate.now().minusDays(364);
        for (int i = 1; i <= 1000; i++) {
            int n = i - 1;
            ObjectNode row = mapper.createObjectNode();
            row.put("id", "test-" + String.format("%04d", i));
            row.put("studentId", "TEST-" + String.format("%04d", i));
            row.put("name", "Fictional Patient " + String.format("%04d", i));
            row.put("course", COURSES.get(n % COURSES.size()));
            row.put("year", YEARS.get(n % YEARS.size()));
            row.put("date", start.plusDays((n * 17L) % 365).toString());
            row.put("bp", SYSTOLIC[n % SYSTOLIC.length] + "/" + DIASTOLIC[(n * 3) % DIASTOLIC.length]);
            row.put("temperature", String.format("%.1f°C", 36.2 + (n % 9) * 0.1));
            row.put("height", (150 + (n * 7) % 41) + " cm");
            row.put("weight", (45 + (n * 11) % 51) + " kg");
            row.put("purpose", PURPOSES.get(n % PURPOSES.size()));
            row.put("testData", true);
            records.add(row);
        }
        state.set("medicalRecords", records);
        if (!state.has("requests")) state.putArray("requests");
        if (!state.has("queue")) state.putArray("queue");
        if (!state.has("consultations")) state.putArray("consultations");
        if (!state.has("students")) state.putArray("students");
        if (!state.has("audit")) state.putArray("audit");
        if (!state.has("nextRecordId")) state.put("nextRecordId", 1);
        return state;
    }
}