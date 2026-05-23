package com.hotel.management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.hotel.management.entity.Payment;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByPaymentStatus(String paymentStatus);

    Page<Payment> findByBookingUserUsername(String username, Pageable pageable);

    Optional<Payment> findByBooking_BookingId(Long bookingId);

    // Get all payments of a user (via booking → user)
    Page<Payment> findByBooking_User_Username(String username, Pageable pageable);

    // Get all payments with a specific status
    Page<Payment> findByPaymentStatus(String paymentStatus, Pageable pageable);

    // Find payment by transaction ID
    Optional<Payment> findByTransactionId(String transactionId);
}
