package com.hotel.management.dto.Tent;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Date;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class BookedDateRange {
    private Long bookingId;
    private Date checkInDate;
    private Date checkOutDate;
}
