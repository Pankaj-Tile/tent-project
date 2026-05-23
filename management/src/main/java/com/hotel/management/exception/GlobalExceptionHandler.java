package com.hotel.management.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import com.hotel.management.dto.ErrorResponse;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

/**
 * Global exception handler — handles all common exceptions with proper HTTP
 * status codes.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

        // ============================================
        // 400 — Validation Errors
        // ============================================
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ErrorResponse> handleValidationException(MethodArgumentNotValidException ex) {
                String message = ex.getBindingResult()
                                .getFieldErrors()
                                .stream()
                                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                                .collect(Collectors.joining(", "));

                return buildResponse(HttpStatus.BAD_REQUEST, message);
        }

        // ============================================
        // 400 — General Runtime Errors (business logic)
        // ============================================
        @ExceptionHandler(RuntimeException.class)
        public ResponseEntity<ErrorResponse> handleRuntimeException(RuntimeException ex) {
                return buildResponse(HttpStatus.BAD_REQUEST, ex.getMessage());
        }

        // ============================================
        // 401 — Bad Credentials (login failures)
        // ============================================
        @ExceptionHandler(BadCredentialsException.class)
        public ResponseEntity<ErrorResponse> handleBadCredentials(BadCredentialsException ex) {
                return buildResponse(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        // ============================================
        // 401 — Authentication Failures
        // ============================================
        @ExceptionHandler(AuthenticationException.class)
        public ResponseEntity<ErrorResponse> handleAuthenticationException(AuthenticationException ex) {
                return buildResponse(HttpStatus.UNAUTHORIZED, "Authentication failed: " + ex.getMessage());
        }

        // ============================================
        // 403 — Access Denied (wrong role)
        // ============================================
        @ExceptionHandler(AccessDeniedException.class)
        public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex) {
                return buildResponse(HttpStatus.FORBIDDEN,
                                "Access denied: you don't have permission to perform this action");
        }

        // ============================================
        // 500 — Unexpected server errors
        // ============================================
        @ExceptionHandler(Exception.class)
        public ResponseEntity<ErrorResponse> handleGenericException(Exception ex) {
                return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                                "An unexpected error occurred: " + ex.getMessage());
        }

        // ============================================
        // Helper
        // ============================================
        private ResponseEntity<ErrorResponse> buildResponse(HttpStatus status, String message) {
                ErrorResponse error = new ErrorResponse(status.value(), message, LocalDateTime.now());
                return new ResponseEntity<>(error, status);
        }
}