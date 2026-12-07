package com.clinic.api.service;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.clinic.api.entity.StaffUser;
import com.clinic.api.repository.StaffAccountRepository;

@Service
public class StaffUserDetailsService implements UserDetailsService {
    private final StaffAccountRepository repository;

    public StaffUserDetailsService(StaffAccountRepository repository) {
        this.repository = repository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        StaffUser account = repository.findByUsernameIgnoreCaseAndActiveTrue(username)
            .orElseThrow(() -> new UsernameNotFoundException("Staff account not found."));
        return User.withUsername(account.getUsername())
            .password(account.getPasswordHash())
            .roles(account.getRole())
            .disabled(!account.isActive())
            .build();
    }
}
