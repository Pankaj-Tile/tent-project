package com.hotel.management.service;

import com.hotel.management.entity.Payment;
import com.hotel.management.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import com.hotel.management.dto.Payment.PaymentResponse;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;

    public Page<PaymentResponse> getUserPaymentsPaginated(
            String username,
            Pageable pageable) {
        return paymentRepository
                .findByBookingUserUsername(username, pageable)
                .map(this::mapToPaymentResponse);
    }

    private PaymentResponse mapToPaymentResponse(Payment payment) {

        return new PaymentResponse(
                payment.getPaymentId(),
                payment.getBooking().getBookingId(),
                payment.getBooking().getUser().getUsername(),
                payment.getTransactionId(),
                payment.getAmount(),
                payment.getRefundAmount(),
                payment.getCancellationCharge(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getPaymentDate());
    }
}
