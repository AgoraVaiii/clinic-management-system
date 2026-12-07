package com.clinic.api.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinic.api.service.StaffAccountService;

@RestController
@RequestMapping("/api/demo/auth")
public class StaffAuthController {
    private final StaffAccountService staffAccountService;

    public StaffAuthController(StaffAccountService staffAccountService) {
        this.staffAccountService = staffAccountService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String username = clean(body.get("username")).toLowerCase();
        String password = body.get("password");
        if (username.isEmpty() || password == null)
            return ResponseEntity.badRequest().body(Map.of("error", "Username and password are required."));
        return staffAccountService.login(username, password);
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@AuthenticationPrincipal UserDetails principal) {
        if (principal == null)
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required."));
        var account = staffAccountService.findCurrentAccount(principal.getUsername());
        if (account.isEmpty())
            return ResponseEntity.status(401).body(Map.of("error", "Account is unavailable."));
        return ResponseEntity.ok(account.get());
    }

    @GetMapping("/accounts")
    public Object accounts() {
        return staffAccountService.listAccounts();
    }

    @PostMapping("/accounts")
    public ResponseEntity<?> createAccount(@RequestBody Map<String, String> body) {
        return staffAccountService.createAccount(body);
    }

    @PostMapping("/accounts/{username}/reset")
    public ResponseEntity<?> resetPassword(@PathVariable String username) {
        return staffAccountService.resetPassword(username);
    }

    @DeleteMapping("/accounts/{username}")
    public ResponseEntity<?> deleteAccount(@PathVariable String username,
                                           @AuthenticationPrincipal UserDetails principal) {
        if (principal == null)
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required."));
        return staffAccountService.deleteAccount(username, principal.getUsername());
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body,
                                            @AuthenticationPrincipal UserDetails principal) {
        if (principal == null)
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required."));
        return staffAccountService.changePassword(body, principal.getUsername());
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
