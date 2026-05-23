package com.hotel.management.service;

import com.hotel.management.entity.*;
import com.hotel.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.dto.UserResponse;
import com.hotel.management.dto.Booking.BookingRequest;
import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.dto.Invoice.InvoiceResponse;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final BookingService bookingService;
    private final InvoiceService invoiceService;

    // ==================================================
    // BOOK ROOM (WITH OVERLAP CHECK)
    // ==================================================
    @Transactional
    public BookingResponse bookTent(String username, Long roomId, BookingRequest request) {
        return bookingService.addBookingForUser(username, roomId, request);
    }

    // ==================================================
    // BOOK ROOM AND GENERATE INVOICE
    // ==================================================
    @Transactional
    public InvoiceResponse bookTentAndGenerateInvoice(String username, Long roomId, BookingRequest request) {
        BookingResponse booking = bookingService.addBookingForUser(username, roomId, request);
        return invoiceService.generateInvoice(username, booking.getBookingId());
    }

    // ==================================================
    // CANCEL BOOKING (WITH REFUND LOGIC)
    // ==================================================
    @Transactional
    public void cancelBooking(String username, Long bookingId) {
        bookingService.cancelBookingForUser(username, bookingId);
    }

    public Page<UserResponse> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable)
                .map(this::mapToUserResponse);
    }

    public UserResponse getUserProfile(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return mapToUserResponse(user);
    }

    @Transactional
    public UserResponse updateUserProfile(String username, RegisterRequest request) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // ✅ Only update if new values are provided
        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            user.setEmail(request.getEmail());
        }
        if (request.getMobileNumber() != null && !request.getMobileNumber().isBlank()) {
            user.setMobileNumber(request.getMobileNumber());
        }
        if (request.getAddress() != null && !request.getAddress().isBlank()) {
            user.setAddress(request.getAddress());
        }

        User saved = userRepository.save(user);

        return mapToUserResponse(saved);
    }

    private UserResponse mapToUserResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getName(), // name
                user.getEmail(),
                user.getMobileNumber(),
                user.getAddress(),
                user.getUsername(),
                user.getRole().name() // assuming enum
        );
    }

}
