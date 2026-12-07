package com.clinic.api.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinic.api.entity.StaffUser;

public interface StaffAccountRepository extends JpaRepository<StaffUser, UUID> {
    Optional<StaffUser> findByUsernameIgnoreCaseAndActiveTrue(String username);
    Optional<StaffUser> findByUsernameIgnoreCase(String username);
    List<StaffUser> findAllByOrderByDisplayNameAsc();
}
