package com.hotel.management.dto.Tent;


import lombok.Getter;
import lombok.AllArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * DTO sent to frontend 
 */
@Getter
@Setter
@AllArgsConstructor
public class TentResponse {

    private Long tentId;
    private String tentNumber;
    private String tentType;
    private Double pricePerNight;
    private String location;
    private Integer maxOccupancy;
    private String amenities;
    private String availabilityStatus;
    private List<BookedDateRange> bookedDates;
}
