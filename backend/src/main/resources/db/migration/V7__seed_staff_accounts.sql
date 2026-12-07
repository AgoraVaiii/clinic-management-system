INSERT INTO staff_users (username, display_name, password_hash, role, active, must_change_password)
VALUES
    ('admin', 'Administrator', '$2b$12$bL6Py1t.n15tDeTvvWa5NO1b3UTYigpHLj4zHlpD3xEYdmV2anpzW', 'ADMIN', TRUE, TRUE),
    ('clinician', 'Demo Clinician', '$2b$12$bL6Py1t.n15tDeTvvWa5NO1b3UTYigpHLj4zHlpD3xEYdmV2anpzW', 'CLINICIAN', TRUE, TRUE),
    ('doctor', 'Demo Doctor', '$2b$12$bL6Py1t.n15tDeTvvWa5NO1b3UTYigpHLj4zHlpD3xEYdmV2anpzW', 'DOCTOR', TRUE, TRUE),
    ('dentist', 'Demo Dentist', '$2b$12$bL6Py1t.n15tDeTvvWa5NO1b3UTYigpHLj4zHlpD3xEYdmV2anpzW', 'DENTIST', TRUE, TRUE)
ON CONFLICT (username) DO NOTHING;
