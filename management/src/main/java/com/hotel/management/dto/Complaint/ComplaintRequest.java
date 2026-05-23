package com.hotel.management.dto.Complaint;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ComplaintRequest {

    private Long bookingId; // complaint linked to a booking
    private String category; // e.g. "Service", "Cleanliness"
    private String title; // short summary
    private String description; // detailed complaint
}
