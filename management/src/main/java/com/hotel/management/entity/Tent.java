package com.hotel.management.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Entity
@Getter
@Setter
public class Tent { 

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long tentId;

    @Column(nullable = false, unique = true)
    private String tentNumber;

    private String tentType;
    private Double pricePerNight;
    private String location;

    private Integer maxOccupancy;
    private String amenities;
    private String availabilityStatus;

    @OneToMany(mappedBy = "tent", fetch = FetchType.LAZY)

    private List<Booking> bookings;
}