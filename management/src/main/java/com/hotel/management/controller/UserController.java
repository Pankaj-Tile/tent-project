package com.hotel.management.controller;

import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.dto.UserResponse;
import com.hotel.management.dto.Booking.BookingRequest;
import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.dto.Complaint.ComplaintRequest;
import com.hotel.management.dto.Complaint.ComplaintResponse;
import com.hotel.management.dto.Invoice.InvoiceResponse;
import com.hotel.management.dto.Tent.TentAvailability;
import com.hotel.management.dto.Tent.TentAvailabilityRequest;
import com.hotel.management.dto.Tent.TentResponse;
import com.hotel.management.service.BookingService;
import com.hotel.management.service.ComplaintService;
import com.hotel.management.service.InvoiceService;
import com.hotel.management.service.TentService;
import com.hotel.management.service.SearchService;
import com.hotel.management.service.UserService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;


@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@PreAuthorize("hasRole('USER')")
public class UserController {

        private final UserService userService;
        private final TentService tentService;
        private final SearchService searchService;
        private final BookingService bookingService;
        private final ComplaintService complaintService;
        private final InvoiceService invoiceService;

        // ==================== TENT BROWSING ====================

        @GetMapping("/paged")
        public ResponseEntity<Page<TentResponse>> getAllTentsPaginated(
                        @PageableDefault(size = 10) Pageable pageable) {
                return ResponseEntity.ok(tentService.getAllTentsPaginated(pageable));
        }

        @GetMapping("/tents/{tentId}")
        public ResponseEntity<TentResponse> getTentById(@PathVariable Long tentId) {
                return ResponseEntity.ok(tentService.getTentById(tentId));
        }

        @GetMapping("/available")
        public ResponseEntity<Page<TentResponse>> getAvailableTents(Pageable pageable) {
                return ResponseEntity.ok(tentService.getAvailableTents(pageable));
        }

        @PostMapping("/tents/availability")
        public ResponseEntity<Page<TentResponse>> getAvailableTentsByDate(
                        @RequestBody TentAvailabilityRequest request, Pageable pageable) {
                return ResponseEntity.ok(tentService.searchAvailableTents(
                                request.getCheckIn(), request.getCheckOut(),
                                request.getAdults(), request.getChildren(), pageable));
        }


        @PostMapping("/tents/availability/filter")
public ResponseEntity<Page<TentResponse>> getAvailableTentsByFilter(
        @RequestBody TentAvailability request,
        @PageableDefault(size = 10) Pageable pageable) {

    return ResponseEntity.ok(
            searchService.searchAvailableTents(request, pageable));
}

        // ==================== BOOKINGS ====================

        @PostMapping("/{username}/book/{tentId}")
        public ResponseEntity<InvoiceResponse> bookTent(
                        @PathVariable String username,
                        @PathVariable Long tentId,
                        @RequestBody BookingRequest booking) {
                return ResponseEntity.ok(userService.bookTentAndGenerateInvoice(username, tentId, booking));
        }

        @GetMapping("/{username}/bookings")
        public ResponseEntity<Page<BookingResponse>> getBookings(
                        @PathVariable String username,
                        @PageableDefault(size = 10, sort = "bookingId", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
                return ResponseEntity.ok(bookingService.getUserBookingsPaginated(username, pageable));
        }

        @GetMapping("/{username}/bookings/{bookingId}")
        public ResponseEntity<BookingResponse> getBookingById(
                        @PathVariable String username,
                        @PathVariable Long bookingId) {
                return ResponseEntity.ok(bookingService.getBookingByIdForUser(username, bookingId));
        }

        @PutMapping("/{username}/cancel/{bookingId}")
        public ResponseEntity<String> cancelBooking(
                        @PathVariable String username,
                        @PathVariable Long bookingId) {
                userService.cancelBooking(username, bookingId);
                return ResponseEntity.ok("Booking cancelled successfully");
        }

        @PutMapping("/{username}/reschedule/{bookingId}")
        public ResponseEntity<?> rescheduleBooking(
                        @PathVariable String username,
                        @PathVariable Long bookingId,
                        @RequestBody BookingRequest request) {
                try {
                        BookingResponse response = bookingService.rescheduleBooking(username, bookingId, request);
                        return ResponseEntity.ok(response);
                } catch (Exception e) {
                        e.printStackTrace(); // Print full stack trace to console
                        return ResponseEntity.badRequest().body(
                                java.util.Map.of("message", e.getMessage() != null ? e.getMessage() : "Unknown error")
                        );
                }
        }

        // ==================== INVOICE ====================

        @GetMapping("/{username}/invoice/{bookingId}")
        public ResponseEntity<InvoiceResponse> getInvoice(
                        @PathVariable String username,
                        @PathVariable Long bookingId) {
                return ResponseEntity.ok(invoiceService.getInvoiceByBookingId(username, bookingId));
        }

        @GetMapping("/{username}/invoice/{bookingId}/download")
        public ResponseEntity<byte[]> downloadInvoicePdf(
                        @PathVariable String username,
                        @PathVariable Long bookingId) {
                byte[] pdf = invoiceService.generateInvoicePdf(username, bookingId);
                return ResponseEntity.ok()
                                .header(HttpHeaders.CONTENT_DISPOSITION,
                                                "attachment; filename=\"invoice-" + bookingId + ".pdf\"")
                                .contentType(MediaType.APPLICATION_PDF)
                                .body(pdf);
        }

        // ==================== COMPLAINTS ====================

        @PostMapping("/{username}/submitcomplaint")
        public ResponseEntity<ComplaintResponse> submitComplaint(
                        @PathVariable String username,
                        @RequestBody ComplaintRequest request) { 
                return ResponseEntity.ok(complaintService.submitComplaint(username, request));
        }

        @GetMapping("{username}/my/complaints")
        public ResponseEntity<Page<ComplaintResponse>> viewMyComplaints(
                        @PathVariable String username,
                        @PageableDefault(size = 10) Pageable pageable) {
                return ResponseEntity.ok(complaintService.getComplaintsByUser(username, pageable));
        }

        @PutMapping("/{username}/{complaintId}/confirm")
        public ResponseEntity<ComplaintResponse> confirmResolution(
                        @PathVariable Long complaintId,
                        @PathVariable String username) {
                return ResponseEntity.ok(complaintService.confirmResolution(complaintId, username));
        }

        @PutMapping("/{username}/{complaintId}/reopen")
        public ResponseEntity<ComplaintResponse> reopenComplaint(
                        @PathVariable Long complaintId,
                        @PathVariable String username) {
                return ResponseEntity.ok(complaintService.reopenComplaint(complaintId, username));
        }

        @GetMapping("/{username}/bookings/active")
        public ResponseEntity<Page<BookingResponse>> getActiveBookingsForComplaint(
                        @PathVariable String username,
                        @PageableDefault(size = 100) Pageable pageable) {
                return ResponseEntity.ok(bookingService.getActiveBookingsForUser(username, pageable));
        }

        // ==================== PROFILE ====================

        @GetMapping("/{username}/profile")
        public ResponseEntity<UserResponse> getProfile(@PathVariable String username) {
                return ResponseEntity.ok(userService.getUserProfile(username));
        }

        @PutMapping("/{username}/profile")
        public ResponseEntity<UserResponse> updateProfile(
                        @PathVariable String username,
                        @RequestBody RegisterRequest request) {
                return ResponseEntity.ok(userService.updateUserProfile(username, request));
        }
}
