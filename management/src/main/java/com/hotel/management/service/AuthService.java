package com.hotel.management.service;

import java.util.Date;
import java.util.UUID;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hotel.management.dto.LoginRequest;
import com.hotel.management.dto.LoginResponse;
import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.entity.PasswordResetToken;
import com.hotel.management.entity.User;
import com.hotel.management.entity.UserRole;
import com.hotel.management.repository.PasswordResetTokenRepository;
import com.hotel.management.repository.UserRepository;
import com.hotel.management.security.JwtUtil;
import com.hotel.management.security.TokenBlacklist;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final TokenBlacklist tokenBlacklist;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
     private final AuthenticationManager authenticationManager;

     public LoginResponse login(LoginRequest request) {

        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));
       
        // 🚨 Check if account is INACTIVE first (before checking lock or password)
        if(!user.getStatus().equals("ACTIVE")) {
            throw new RuntimeException("Your account is inactive. Please contact support.");
        }

        // 🚨 Check if account is LOCKED
        if (user.isAccountLocked()) {
            throw new RuntimeException("Your account is locked due to multiple failed login attempts. Please reset your password to unlock your account.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getUsername(),
                            request.getPassword()));

            // ✅ SUCCESS → reset attempts
            user.setFailedAttempts(0);
            userRepository.save(user);

        } catch (BadCredentialsException e) {

            // ❌ FAILED → increment
            int attempts = user.getFailedAttempts() + 1;
            user.setFailedAttempts(attempts);

            // 🔒 Lock after 3 attempts
            if (attempts >= 3) {
                user.setAccountLocked(true);
                userRepository.save(user);
                throw new RuntimeException("Your account has been locked due to multiple failed login attempts. Please reset your password to unlock your account.");
            }

            userRepository.save(user);

            // Show remaining attempts
            int remainingAttempts = 3 - attempts;
            throw new RuntimeException("Invalid username or password. " + remainingAttempts + " attempt(s) remaining before account lock.");
        }

        // ✅ Generate tokens
        String accessToken = jwtUtil.generateToken(
                user.getUsername(),
                user.getRole().name());

        String refreshToken = jwtUtil.generateRefreshToken(
                user.getUsername(),
                user.getRole().name());

        return new LoginResponse(
                accessToken,
                user.getUsername(),
                user.getRole().name(),
                refreshToken);
    }

    // =============================================
    // REGISTER
    // =============================================
    public void register(RegisterRequest request) {

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already exists");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        if (userRepository.existsByMobileNumber(request.getMobileNumber())) {
            throw new RuntimeException("Mobile number already exists");
        }

        User user = new User();
        user.setName(request.getName());
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setMobileNumber(request.getMobileNumber());
        user.setAddress(request.getAddress());
        user.setStatus("ACTIVE");
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        UserRole role;
        try {
            role = request.getRole() == null
                    ? UserRole.USER
                    : UserRole.valueOf(request.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid role provided");
        }

        user.setRole(role);
        userRepository.save(user);
    }

    // =============================================
    // REFRESH TOKEN
    // =============================================
    public String refreshToken(String oldToken) {
        if (tokenBlacklist.isBlacklisted(oldToken)) {
            throw new RuntimeException("Token has been invalidated.");
        }
        if (!jwtUtil.validateToken(oldToken)) {
            throw new RuntimeException("Invalid or expired token.");
        }

        String username = jwtUtil.extractUsername(oldToken);
        String role = jwtUtil.extractRole(oldToken);

        // Blacklist the old token to prevent reuse
        tokenBlacklist.add(oldToken);

        return jwtUtil.generateToken(username, role);
    }

    // =============================================
    // LOGOUT (blacklist the token)
    // =============================================
    public void logout(String token) {
        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);
        }
        if (token == null || token.isBlank()) {
            throw new RuntimeException("Token is required for logout.");
        }
        tokenBlacklist.add(token);
    }

    // =============================================
    // CHANGE PASSWORD (authenticated user)
    // =============================================
    @Transactional
    public void changePassword(String username, String oldPassword, String newPassword) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new RuntimeException("Old password is incorrect");
        }

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new RuntimeException("New password must be different from old password");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    // =============================================
    // FORGOT PASSWORD (generate reset token)
    // =============================================
    @Transactional
public String forgotPassword(String email) {

    User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new RuntimeException("No account found with this email address"));

    // 🔓 If account was locked due to failed attempts → unlock it
    if (user.isAccountLocked()) {
        user.setAccountLocked(false);
        user.setFailedAttempts(0);
      
        userRepository.save(user);
    }

    // 🧹 Delete any existing tokens for this user
    passwordResetTokenRepository.deleteByUserUsername(user.getUsername());

    // 🎫 Create new reset token valid for 30 minutes
    String token = UUID.randomUUID().toString();
    Date expiry = new Date(System.currentTimeMillis() + 30 * 60 * 1000);

    PasswordResetToken resetToken = new PasswordResetToken();
    resetToken.setToken(token);
    resetToken.setUser(user);
    resetToken.setExpiryDate(expiry);
    resetToken.setUsed(false);

    passwordResetTokenRepository.save(resetToken);

    // In production: send email. For now, return token
    return token;
}

    // =============================================
    // RESET PASSWORD (using reset token)
    // =============================================
    @Transactional
    public void resetPassword(String token, String newPassword) {

        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid or expired reset token"));

        if (resetToken.isUsed()) {
            throw new RuntimeException("Reset token has already been used");
        }

        if (resetToken.isExpired()) {
            throw new RuntimeException("Reset token has expired. Please request a new one.");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // Mark token as used
        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
    }

    // =============================================
    // VERIFY EMAIL EXISTS
    // =============================================
    public boolean verifyEmailExists(String email) {
        return userRepository.findByEmail(email).isPresent();
    }

    // =============================================
    // VERIFY OTP (hardcoded: 1111, 0000, 3333)
    // =============================================
    public boolean verifyOtp(String email, String otp) {
        // Hardcoded OTPs
        return "1111".equals(otp) || "0000".equals(otp) || "3333".equals(otp);
    }

    // =============================================
    // RESET PASSWORD WITH OTP (no old password needed)
    // =============================================
    @Transactional
    public void resetPasswordWithOtp(String email, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Reset password
        user.setPassword(passwordEncoder.encode(newPassword));

        // If account was locked, unlock it and reset failed attempts
        if (user.isAccountLocked()) {
            user.setAccountLocked(false);
            user.setFailedAttempts(0);
        }

        userRepository.save(user);
    }

    // =============================================
    // CHECK USERNAME AVAILABILITY
    // =============================================
    public boolean isUsernameAvailable(String username) {
        return !userRepository.findByUsername(username).isPresent();
    }
}
