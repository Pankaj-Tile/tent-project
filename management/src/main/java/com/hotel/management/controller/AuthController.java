package com.hotel.management.controller;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import com.hotel.management.dto.ChangePasswordRequest;
import com.hotel.management.dto.ForgotPasswordRequest;
import com.hotel.management.dto.LoginRequest;
import com.hotel.management.dto.LoginResponse;
import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.dto.ResetPasswordRequest;

import com.hotel.management.service.AuthService;
import lombok.RequiredArgsConstructor;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

        private final AuthService authService;
       
        // ✅ REGISTER
        @PostMapping("/register")
        public ResponseEntity<String> register(@Valid @RequestBody RegisterRequest request) {
                authService.register(request);
                return ResponseEntity.status(HttpStatus.CREATED).body("User registered successfully");
        }

        // ✅ LOGIN + JWT
        @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request) {
        
        try {
            return ResponseEntity.ok(authService.login(request));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(e.getMessage());
        }
    }

        // ✅ REFRESH TOKEN
        @PostMapping("/refresh")
        public ResponseEntity<Map<String, String>> refreshToken(@RequestHeader("Authorization") String authHeader) {
                String oldToken = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : authHeader;
                String newToken = authService.refreshToken(oldToken);
                return ResponseEntity.ok(Map.of("accessToken", newToken));
        }

        // ✅ LOGOUT
        @PostMapping("/logout")
        public ResponseEntity<String> logout(@RequestHeader("Authorization") String authHeader) {
                authService.logout(authHeader);
                return ResponseEntity.ok("Logged out successfully. Token invalidated.");
        }

        // ✅ CHANGE PASSWORD (authenticated user)
        @PutMapping("/change-password")
        public ResponseEntity<String> changePassword(
                        Principal principal,
                        @Valid @RequestBody ChangePasswordRequest request) {

                authService.changePassword(principal.getName(), request.getOldPassword(), request.getNewPassword());
                
                return ResponseEntity.ok("Password changed successfully");
        }

        // ✅ FORGOT PASSWORD
        @PostMapping("/forgot-password")
        public ResponseEntity<Map<String, String>> forgotPassword(
                        @Valid @RequestBody ForgotPasswordRequest request) {

                String resetToken = authService.forgotPassword(request.getEmail());
                // In production: send email. Return token for testing purposes.
                return ResponseEntity.ok(Map.of(
                                "message", "Password reset token generated successfully",
                                "resetToken", resetToken));
        }

        // ✅ RESET PASSWORD
        @PostMapping("/reset-password")
        public ResponseEntity<String> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
                authService.resetPassword(request.getToken(), request.getNewPassword());
                return ResponseEntity.ok("Password reset successfully. Please login with your new password.");
        }


    // ✅ VERIFY EMAIL FOR PASSWORD RESET
    @PostMapping("/verify-email")
    public ResponseEntity<Map<String, String>> verifyEmail(@RequestBody Map<String, String> request) {
            String email = request.get("email");
            boolean exists = authService.verifyEmailExists(email);

            if (exists) {
                    return ResponseEntity.ok(Map.of(
                            "message", "Email verified successfully",
                            "email", email
                    ));
            } else {
                    return ResponseEntity.status(HttpStatus.NOT_FOUND)
                            .body(Map.of("message", "No account found with this email"));
            }
    }

    // ✅ VERIFY OTP (hardcoded)
    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(@RequestBody Map<String, String> request) {
            String email = request.get("email");
            String otp = request.get("otp");

            boolean isValid = authService.verifyOtp(email, otp);

            if (isValid) {
                    return ResponseEntity.ok(Map.of(
                            "message", "OTP verified successfully",
                            "email", email
                    ));
            } else {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body(Map.of("message", "Invalid OTP"));
            }
    }

    // ✅ RESET PASSWORD WITHOUT OLD PASSWORD
    @PostMapping("/reset-password-with-otp")
    public ResponseEntity<String> resetPasswordWithOtp(@RequestBody Map<String, String> request) {
            String email = request.get("email");
            String newPassword = request.get("newPassword");

            authService.resetPasswordWithOtp(email, newPassword);
            return ResponseEntity.ok("Password reset successfully. You can now login with your new password.");
    }

    // ✅ CHECK USERNAME AVAILABILITY
    @GetMapping("/check-username")
    public ResponseEntity<Map<String, Boolean>> checkUsername(@RequestParam String username) {
            boolean isAvailable = authService.isUsernameAvailable(username);
            return ResponseEntity.ok(Map.of("available", isAvailable));
    }

}
