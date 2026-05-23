package com.hotel.management.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.Date;

@Entity
@Getter
@Setter
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long invoiceId;

    @OneToOne
    @JoinColumn(name = "bookingId", nullable = false)
    private Booking booking;

    private String invoiceNumber;

    @Temporal(TemporalType.TIMESTAMP)
    private Date invoiceDate;

    private Double totalAmount;
    private Double taxes;
    private String roomNumber;
}
