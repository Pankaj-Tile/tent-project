package com.hotel.management.dto.Booking;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Date;

/**
 * DTO sent to frontend for Booking data
 * Does NOT expose full User/Room entity
 */
@Getter
@AllArgsConstructor
public class BookingResponse {

    private Long bookingId;

    // Instead of sending full User object
    private String username;

    // Instead of sending full Tent object
    private Long tentId;
    private String tentNumber;
    private String tentType;
    private String tentLocation;

    private Date checkInDate;
    private Date checkOutDate;

    private Integer adults;
    private Integer children;
    private String paymentMethod;
    private String paymentStatus;

    private Double totalCost;
    private String status;
    
    // Invoice ID for PDF download
    private Long invoiceId;
}
