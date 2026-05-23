package com.hotel.management.dto.Tent;

import lombok.Getter;
import lombok.Setter;

import java.util.Date;

@Getter
@Setter
public class TentAvailability {

    private Date checkIn;
    private Date checkOut;
    private Integer adults;
    private Integer children;

    // 🔍 filters
    private String tentNumber;
    private String tentType;
    private String location;
    private Double minPrice;
    private Double maxPrice;
    private Integer maxOccupancy;
    private String amenities;

    // 🔄 sorting
    private String sortDirection; // ASC or DESC
}
