package com.hotel.management.dto;

import java.time.LocalDateTime;

import lombok.Getter;
import lombok.AllArgsConstructor;
import lombok.Setter;

/**
 * Standard error response format for frontend
 */
@Getter
@Setter
@AllArgsConstructor
public class ErrorResponse {

    private int status;
    private String message;
    private LocalDateTime timestamp;

}
