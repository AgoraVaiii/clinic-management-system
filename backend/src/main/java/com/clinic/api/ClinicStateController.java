package com.clinic.api;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class ClinicStateController {
    private final ClinicStateRepository repository;
    private final DemoRecordService demoRecordService;
    public ClinicStateController(ClinicStateRepository repository, DemoRecordService demoRecordService) {
        this.repository = repository;
        this.demoRecordService = demoRecordService;
    }
    @GetMapping("/health")
    public Health health() { return new Health("ok"); }
    @GetMapping("/state")
    public JsonNode readState() { return repository.read(); }
    @PutMapping("/state")
    public JsonNode saveState(@RequestBody JsonNode state) {
        if (!state.isObject() || !state.path("medicalRecords").isArray()
            || !state.path("requests").isArray() || !state.path("queue").isArray()
            || !state.path("consultations").isArray() || !state.path("students").isArray()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid clinic state payload.");
        }
        repository.write(state);
        return state;
    }
    @PostMapping("/demo/seed-records")
    public JsonNode seedRecords(@RequestParam(defaultValue = "1000") int count) {
        if (!demoRecordService.isEnabled()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Demo data is disabled.");
        if (count != 1000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This trial endpoint generates exactly 1,000 records.");
        JsonNode seeded = demoRecordService.replaceWithFictionalRecords(repository.read());
        repository.write(seeded);
        return seeded;
    }
    public record Health(String status) {}
}