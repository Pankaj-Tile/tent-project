package com.hotel.management.dto.Tent;

import java.util.Date;
import lombok.Getter;  
import lombok.RequiredArgsConstructor;
import lombok.Setter;
@Getter
@Setter
@RequiredArgsConstructor
public class TentAvailabilityRequest {
    private Date checkIn;
    private Date checkOut;
    private Integer adults;
    private Integer children;
}
