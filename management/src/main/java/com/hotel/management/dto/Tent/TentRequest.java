
package com.hotel.management.dto.Tent;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;

/**
 * DTO used when creating or updating a tent
 * (Input from frontend)
 */
@Getter
@Setter
@RequiredArgsConstructor
public class TentRequest { 

    private String tentNumber;
    private String tentType;
    private double pricePerNight;
    private String location;
    private String availabilityStatus;
    private Integer maxOccupancy;
    private String amenities; // Comma-separated list of amenities

}
