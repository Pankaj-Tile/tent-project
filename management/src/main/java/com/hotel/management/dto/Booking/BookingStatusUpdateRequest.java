package com.hotel.management.dto.Booking;

import lombok.Getter;
import lombok.Setter;

/**
 * DTO used to update booking status
 */
@Getter
@Setter
public class BookingStatusUpdateRequest {

    private String status;
}
