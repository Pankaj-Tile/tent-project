package com.hotel.management.dto.Invoice;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class InvoiceUpdateRequest {
    private Double totalAmount;
    private Double taxes;
}
