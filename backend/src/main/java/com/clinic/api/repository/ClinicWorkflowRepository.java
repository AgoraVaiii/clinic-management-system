package com.clinic.api.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ClinicWorkflowRepository {
    private final JdbcTemplate jdbc;

    public ClinicWorkflowRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public JdbcTemplate jdbcTemplate() {
        return jdbc;
    }
}
