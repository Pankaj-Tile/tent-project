package com.hotel.management.dto.Invoice;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Date;

import com.hotel.management.dto.Booking.BookingResponse;

/**
 * DTO sent to frontend for Invoice
 */
@Getter
@AllArgsConstructor
public class InvoiceResponse {

    private Long invoiceId;

    private BookingResponse bookingResponse;
    private String username;

    private String invoiceNumber;
    private Date invoiceDate;

    private Double totalAmount;
    private Double taxes;
    private String roomNumber;
}
