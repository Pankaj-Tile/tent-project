package com.hotel.management.config;

import com.hotel.management.entity.User;
import com.hotel.management.entity.UserRole;
import com.hotel.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.super-admin.username}")
    private String superAdminUsername;

    @Value("${app.super-admin.email}")
    private String superAdminEmail;

    @Value("${app.super-admin.name}")
    private String superAdminName;

    @Value("${app.super-admin.password}")
    private String superAdminPassword;

    @Value("${app.super-admin.mobile}")
    private String superAdminMobile;

    @Override
    public void run(String... args) throws Exception {
        createSuperAdminIfNotExists();
    }

    private void createSuperAdminIfNotExists() {
        // Check if super admin already exists
        if (userRepository.findByUsername(superAdminUsername).isPresent()) {
            log.info("Super Admin already exists: {}", superAdminUsername);
            return;
        }

        // Create super admin
        User superAdmin = User.builder()
                .name(superAdminName)
                .username(superAdminUsername)
                .email(superAdminEmail)
                .mobileNumber(superAdminMobile)
                .address("AuroraHeights Hotel, Main Office")
                .password(passwordEncoder.encode(superAdminPassword))
                .role(UserRole.ADMIN)
                .status("ACTIVE")
                .failedAttempts(0)
                .accountLocked(false)
                .build();

        userRepository.save(superAdmin);
        
        log.info("========================================");
        log.info("Super Admin Created Successfully!");
        log.info("Username: {}", superAdminUsername);
        log.info("Email: {}", superAdminEmail);
        log.info("Password: {}", superAdminPassword);
        log.info("========================================");
        log.warn("⚠️ IMPORTANT: This super admin account cannot be modified or deleted by other admins!");
    }
}
