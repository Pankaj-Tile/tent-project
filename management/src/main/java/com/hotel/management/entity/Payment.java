package com.hotel.management.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.Date;

@Entity
@Getter
@Setter
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long paymentId;

    @OneToOne
    @JoinColumn(name = "bookingId", nullable = false)
    private Booking booking;

    private String transactionId;

    // Total amount paid (Tent + tax)
    private Double amount;

    // Amount refunded to user
    private Double refundAmount;

    // Amount deducted as cancellation charge
    private Double cancellationCharge;

    private String paymentMethod;

    /**
     * PENDING
     * SUCCESS
     * REFUNDED_FULL
     * REFUNDED_PARTIAL
     * NO_REFUND
     */
    private String paymentStatus;

    @Temporal(TemporalType.TIMESTAMP)
    private Date paymentDate;
}
