package com.clinic.api.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.clinic.api.dto.StaffAccountView;
import com.clinic.api.entity.StaffUser;
import com.clinic.api.repository.StaffAccountRepository;

@Service
public class StaffAccountService {
    private static final String DEFAULT_PASSWORD = "123456";
    private final StaffAccountRepository repository;
    private final PasswordEncoder passwordEncoder;

    public StaffAccountService(StaffAccountRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    public ResponseEntity<?> login(String username, String password) {
        Optional<StaffUser> match = repository.findByUsernameIgnoreCaseAndActiveTrue(username);
        if (match.isEmpty() || !passwordEncoder.matches(password, match.get().getPasswordHash()))
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Incorrect username or password."));
        return ResponseEntity.ok(toView(match.get()));
    }

    public Optional<StaffAccountView> findCurrentAccount(String username) {
        return repository.findByUsernameIgnoreCaseAndActiveTrue(username).map(this::toView);
    }

    public List<StaffAccountView> listAccounts() {
        return repository.findAllByOrderByDisplayNameAsc().stream().map(this::toView).toList();
    }

    public ResponseEntity<?> createAccount(Map<String, String> body) {
        String name = clean(body.get("name"));
        String username = clean(body.get("username")).toLowerCase();
        String role = clean(body.get("role")).toUpperCase(java.util.Locale.ROOT);
        if (name.isEmpty() || !username.matches("[a-z0-9_.-]{3,40}")
            || !List.of("CLINICIAN", "DOCTOR", "DENTIST").contains(role))
            return ResponseEntity.badRequest().body(Map.of("error", "Enter a valid name, username, and staff role."));
        if (repository.findByUsernameIgnoreCase(username).isPresent())
            return ResponseEntity.badRequest().body(Map.of("error", "A staff account with that username already exists."));

        StaffUser account = new StaffUser();
        account.setId(UUID.randomUUID());
        account.setUsername(username);
        account.setDisplayName(name);
        account.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
        account.setRole(role);
        account.setActive(true);
        account.setMustChangePassword(true);
        repository.save(account);
        return ResponseEntity.ok(Map.of("ok", true, "message", "Account created. Temporary password: " + DEFAULT_PASSWORD));
    }

    public ResponseEntity<?> resetPassword(String username) {
        Optional<StaffUser> match = repository.findByUsernameIgnoreCaseAndActiveTrue(username);
        if (match.isEmpty())
            return ResponseEntity.badRequest().body(Map.of("error", "Staff account not found."));
        StaffUser account = match.get();
        account.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
        account.setMustChangePassword(true);
        repository.save(account);
        return ResponseEntity.ok(Map.of("ok", true, "message", "Password reset. Temporary password: " + DEFAULT_PASSWORD));
    }

    public ResponseEntity<?> deleteAccount(String username, String currentUsername) {
        if (currentUsername.equalsIgnoreCase(username))
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot delete the account you are currently signed in with."));
        Optional<StaffUser> match = repository.findByUsernameIgnoreCaseAndActiveTrue(username);
        if (match.isEmpty())
            return ResponseEntity.badRequest().body(Map.of("error", "Staff account not found."));
        StaffUser account = match.get();
        account.setActive(false);
        account.setMustChangePassword(false);
        repository.save(account);
        return ResponseEntity.ok(Map.of("ok", true, "message", "Staff account was deleted."));
    }

    public ResponseEntity<?> changePassword(Map<String, String> body, String username) {
        String current = body.get("current");
        String next = body.get("next");
        String confirmation = body.get("confirmation");
        boolean isDefaultPrompt = Boolean.parseBoolean(body.get("isDefaultPrompt"));
        Optional<StaffUser> match = repository.findByUsernameIgnoreCaseAndActiveTrue(username);
        if (match.isEmpty())
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Authentication required."));
        StaffUser account = match.get();
        if (next == null || next.length() < 8 || DEFAULT_PASSWORD.equals(next) || !next.equals(confirmation))
            return ResponseEntity.badRequest().body(Map.of("error", "Choose a valid password of at least 8 characters and confirm it."));
        if (!isDefaultPrompt && (current == null || !passwordEncoder.matches(current, account.getPasswordHash())))
            return ResponseEntity.badRequest().body(Map.of("error", "Current password is incorrect."));
        if (isDefaultPrompt && !passwordEncoder.matches(DEFAULT_PASSWORD, account.getPasswordHash()))
            return ResponseEntity.badRequest().body(Map.of("error", "The default-password change prompt is no longer valid."));
        account.setPasswordHash(passwordEncoder.encode(next));
        account.setMustChangePassword(false);
        repository.save(account);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private StaffAccountView toView(StaffUser account) {
        return new StaffAccountView(
            account.getId(),
            account.getUsername(),
            account.getDisplayName(),
            account.getRole().toLowerCase(),
            account.isActive(),
            account.isMustChangePassword());
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
