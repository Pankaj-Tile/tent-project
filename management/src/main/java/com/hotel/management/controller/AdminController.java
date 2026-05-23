package com.hotel.management.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.dto.AdminDTO.AdminUserResponse;
import com.hotel.management.dto.AdminDTO.DashboardOverview;
import com.hotel.management.dto.AdminDTO.UpdateUserStatusRequest;
import com.hotel.management.dto.Booking.BookingRequest;
import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.dto.Complaint.ComplaintResponse;
import com.hotel.management.dto.Invoice.InvoiceResponse;
import com.hotel.management.dto.Invoice.InvoiceUpdateRequest;
import com.hotel.management.dto.Tent.TentRequest;
import com.hotel.management.dto.Tent.TentResponse;
import com.hotel.management.service.AdminService;
import com.hotel.management.service.BookingService;
import com.hotel.management.service.ComplaintService;
import com.hotel.management.service.InvoiceService;
import com.hotel.management.service.TentService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final BookingService bookingService;
    private final AdminService adminService;
    private final TentService tentService;
    private final ComplaintService complaintService;
    private final InvoiceService invoiceService;

    // ==================== TENT MANAGEMENT ====================

    @GetMapping("/tents")
    public ResponseEntity<List<TentResponse>> getAllTents() {
        return ResponseEntity.ok(tentService.getAllTents());
    }

    @GetMapping("/tents/{tentId}")
    public ResponseEntity<TentResponse> getTentById(@PathVariable Long tentId) {
        return ResponseEntity.ok(tentService.getTentById(tentId));
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<TentResponse>> getAllTentsPaginated(
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(tentService.getAllTentsPaginated(pageable));
    }

    @GetMapping("/tents/search")
    public ResponseEntity<Page<TentResponse>> searchAndFilterTents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String tentType,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) String availabilityStatus,
            @RequestParam(required = false) String amenities,
            @RequestParam(required = false) Integer maxOccupancy,
            @RequestParam(required = false) String date,
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(tentService.searchAndFilterTents(
            search, tentType, location, minPrice, maxPrice, availabilityStatus, 
            amenities, maxOccupancy, date, pageable));
    }

    @GetMapping("/available")
    public ResponseEntity<List<TentResponse>> getAvailableTents() {
        return ResponseEntity.ok(tentService.getAvailableTents());
    }

    @PostMapping("/addtent")
    public ResponseEntity<TentResponse> addTent(@RequestBody TentRequest tentRequest) {
        return ResponseEntity.ok(tentService.addTent(tentRequest));

    }

    @PostMapping("/addtent/upload")
    public ResponseEntity<List<TentResponse>> uploadTents(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(tentService.uploadTentsFromCsv(file));
    }

    @PutMapping("/tents/{tentId}")
    public ResponseEntity<TentResponse> updateTent(@PathVariable Long tentId,
            @RequestBody TentRequest tentRequest) {
        return ResponseEntity.ok(tentService.updateTent(tentId, tentRequest));
    }

    @DeleteMapping("/tents/{tentId}")
    public ResponseEntity<Void> deleteTent(@PathVariable Long tentId) {
        tentService.deleteTent(tentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/check-tent-number")
    public ResponseEntity<Map<String, Boolean>> checkTentNumber(@RequestParam String tentNumber) {
        boolean isAvailable = tentService.isTentNumberAvailable(tentNumber);
        return ResponseEntity.ok(Map.of("available", isAvailable));
    }

    // ==================== USER MANAGEMENT ====================

    @GetMapping("/users")
    public ResponseEntity<Page<AdminUserResponse>> getAllUsers(
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(adminService.getAllUsers(pageable));
    }

    @PostMapping("/users")
    public ResponseEntity<AdminUserResponse> addUser(@RequestBody RegisterRequest registerRequest) {
        return ResponseEntity.ok(adminService.addUser(registerRequest));
    }

    @PutMapping("/users/{userId}")
    public ResponseEntity<AdminUserResponse> updateUser(@PathVariable Long userId,
            @RequestBody RegisterRequest registerRequest) {
        return ResponseEntity.ok(adminService.updateUser(userId, registerRequest));
    } 

    @PatchMapping("/users/{userId}/status")
public ResponseEntity<AdminUserResponse> updateUserStatus(
        @PathVariable Long userId,
        @Valid @RequestBody UpdateUserStatusRequest request) {

    return ResponseEntity.ok(
            adminService.updateUserStatus(userId, request.getStatus()));
}


    @DeleteMapping("/users/{userId}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long userId) {
        adminService.deleteUser(userId);
        return ResponseEntity.noContent().build();
    }

    // ==================== BOOKING MANAGEMENT ====================

    @GetMapping("/bookings")
    public Page<BookingResponse> allBookings(
            @PageableDefault(size = 10, sort = "bookingId", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return bookingService.getAllBookingsPaginated(pageable);
    }

    @GetMapping("/bookings/search")
    public ResponseEntity<Page<BookingResponse>> searchAndFilterBookings(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String tentType,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(bookingService.searchAndFilterBookings(
            search, status, tentType, startDate, endDate, pageable));
    }

    @GetMapping("/bookings/{bookingId}")
    public ResponseEntity<BookingResponse> getBookingById(@PathVariable Long bookingId) {
        return ResponseEntity.ok(bookingService.getBookingById(bookingId));
    }

    @PostMapping("/{username}/add/booking/{tentId}")
    public BookingResponse addBooking(
            @PathVariable String username,
            @PathVariable Long tentId,
            @RequestBody BookingRequest request) {
        return adminService.addBookingByAdmin(username, tentId, request);
        

    }

    @PutMapping("/bookings/{id}")
    public BookingResponse updateBookingStatus(@PathVariable Long id, @RequestParam String status) {
        return bookingService.updateBookingStatus(id, status);
    }

    @PutMapping("/bookings/{id}/edit")
    public ResponseEntity<BookingResponse> updateBooking(
            @PathVariable Long id,
            @RequestBody BookingRequest request) {
        return ResponseEntity.ok(bookingService.updateBookingByAdmin(id, request));
    }

    @DeleteMapping("/bookings/{id}")
    public ResponseEntity<Void> cancelBooking(@PathVariable Long id) {
        bookingService.cancelBookingByAdmin(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/bookings/{id}/delete")
    public ResponseEntity<Void> deleteBookingPermanently(@PathVariable Long id) {
        bookingService.deleteBookingPermanently(id);
        return ResponseEntity.noContent().build();
    }

    // ==================== INVOICE MANAGEMENT ====================

    @GetMapping("/invoices")
    public ResponseEntity<Page<InvoiceResponse>> getAllInvoices(
            @PageableDefault(size = 10, sort = "invoiceId", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(invoiceService.getAllInvoices(pageable));
    }

    @GetMapping("/invoices/search")
    public ResponseEntity<Page<InvoiceResponse>> searchInvoices(
            @RequestParam(required = false) String invoiceNumber,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) Long bookingId,
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(invoiceService.searchInvoices(invoiceNumber, username, bookingId, pageable));
    }

    @GetMapping("/invoices/{invoiceId}")
    public ResponseEntity<InvoiceResponse> getInvoiceById(@PathVariable Long invoiceId) {
        return ResponseEntity.ok(invoiceService.getInvoiceById(invoiceId));
    }

    @PostMapping("/invoices/generate/{bookingId}")
    public ResponseEntity<InvoiceResponse> generateInvoiceForBooking(@PathVariable Long bookingId) {
        return ResponseEntity.ok(invoiceService.generateInvoiceForBooking(bookingId));
    }

    @PutMapping("/invoices/{invoiceId}")
    public ResponseEntity<InvoiceResponse> updateInvoice(
            @PathVariable Long invoiceId,
            @RequestBody InvoiceUpdateRequest request) {
        return ResponseEntity.ok(invoiceService.updateInvoice(invoiceId, request));
    }

    @GetMapping("/invoices/{bookingId}/download")
    public ResponseEntity<byte[]> downloadInvoicePdf(@PathVariable Long bookingId) {
        byte[] pdf = invoiceService.generateInvoicePdfForAdmin(bookingId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=invoice-" + bookingId + ".pdf")
                .header(HttpHeaders.CONTENT_TYPE, "application/pdf")
                .body(pdf);
    }

    // ==================== COMPLAINT MANAGEMENT ====================

    @GetMapping("/complaints")
    public List<ComplaintResponse> viewAllComplaints() {
        return complaintService.getAllComplaints();
    }

    @PutMapping("/complaints/{complaintId}/assign/{staffId}")
    public ComplaintResponse assignStaff(@PathVariable Long complaintId,
            @PathVariable Long staffId) {
        return complaintService.assignStaff(complaintId, staffId);
    }

    @PutMapping("/complaints/{complaintId}/priority")
    public ComplaintResponse setPriorityLevel(@PathVariable Long complaintId,
            @RequestBody String priorityLevel) {
        return complaintService.setPriorityLevel(complaintId, priorityLevel);
    }

    // ==================== DASHBOARD & ANALYTICS ====================

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardOverview> getDashboardOverview() {
        return ResponseEntity.ok(adminService.getDashboardOverview());
    }

    // ==================== ADMIN PROFILE ====================
    
    @GetMapping("/{username}/profile")
    public ResponseEntity<?> getAdminProfile(@PathVariable String username) {
        return ResponseEntity.ok(adminService.getUserProfile(username));
    }

    @PutMapping("/{username}/profile")
    public ResponseEntity<?> updateAdminProfile(
            @PathVariable String username,
            @RequestBody @Valid RegisterRequest request) {
        return ResponseEntity.ok(adminService.updateUserProfile(username, request));
    }
}
