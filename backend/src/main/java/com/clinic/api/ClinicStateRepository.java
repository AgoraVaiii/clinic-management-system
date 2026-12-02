package com.clinic.api;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
@Repository
public class ClinicStateRepository {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    public ClinicStateRepository(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }
    public JsonNode read() {
        String payload = jdbc.queryForObject("select payload::text from clinic_state where id = 1", String.class);
        try { return mapper.readTree(payload); }
        catch (Exception e) { throw new IllegalStateException("Could not read clinic state JSON.", e); }
    }
    public void write(JsonNode state) {
        try {
            String json = mapper.writeValueAsString(state);
            jdbc.update("update clinic_state set payload = cast(? as jsonb), updated_at = now() where id = 1", json);
        } catch (Exception e) { throw new IllegalArgumentException("Could not save clinic state JSON.", e); }
    }
}