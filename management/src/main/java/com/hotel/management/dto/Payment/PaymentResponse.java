package com.hotel.management.dto.Payment;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Date;

/**
 * DTO sent to frontend for Payment
 */
@Getter
@AllArgsConstructor
public class PaymentResponse {

    private Long paymentId;

    private Long bookingId;
    private String username;

    private String transactionId;
    private Double amount;
    private Double refundAmount;
    private Double cancellationCharge;
    private String paymentMethod;
    private String paymentStatus;
    private Date paymentDate;
}
