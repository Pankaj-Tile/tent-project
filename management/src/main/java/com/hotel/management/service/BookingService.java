package com.hotel.management.service;

import com.hotel.management.dto.Booking.BookingRequest;
import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Invoice;
import com.hotel.management.entity.Payment;
import com.hotel.management.entity.Tent;
import com.hotel.management.entity.User;
import com.hotel.management.repository.BookingRepository;
import com.hotel.management.repository.ComplaintRepository;
import com.hotel.management.repository.InvoiceRepository;
import com.hotel.management.repository.PaymentRepository;
import com.hotel.management.repository.TentRepository;
import com.hotel.management.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final TentRepository roomRepository;
    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;
    private final ComplaintRepository complaintRepository;

    @Transactional
    public BookingResponse addBookingForUser(String username, Long tentId, BookingRequest request) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Tent tent = roomRepository.findById(tentId)
                .orElseThrow(() -> new RuntimeException("Tent not found"));

        if (request.getCheckIn() == null || request.getCheckOut() == null) {
            throw new RuntimeException("Check-in and Check-out dates are required");
        }

        // Max occupancy check
        int totalGuests = (request.getAdults() != null ? request.getAdults() : 0) + 
                         (request.getChildren() != null ? request.getChildren() : 0);
        if (totalGuests > tent.getMaxOccupancy()) {
            throw new RuntimeException("Total guests (" + totalGuests + ") exceeds tent's maximum occupancy of " + tent.getMaxOccupancy());
        }

        //  Past date check
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        if (request.getCheckIn().isBefore(today)) {
            throw new RuntimeException("Check-in date cannot be in the past");
        }

        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new RuntimeException("Check-out must be after check-in");
        }

        // Convert LocalDate to Date for database
        Date checkInDate = Date.from(request.getCheckIn().atStartOfDay(ZoneId.systemDefault()).toInstant());
        Date checkOutDate = Date.from(request.getCheckOut().atStartOfDay(ZoneId.systemDefault()).toInstant());

        // overlap check
        boolean tentAlreadyBooked = bookingRepository
                .existsByTentAndStatusAndCheckInDateLessThanAndCheckOutDateGreaterThan(
                        tent, "CONFIRMED", checkOutDate, checkInDate);

        if (tentAlreadyBooked) {
            throw new RuntimeException("Tent already booked for selected dates");
        }

        //  calculate nights
        long nights = ChronoUnit.DAYS.between(request.getCheckIn(), request.getCheckOut());

        if (nights <= 0) {
            throw new RuntimeException("Number of nights must be at least 1");
        }

        double basePrice = nights * tent.getPricePerNight();
        double tax = basePrice * 0.18; // 18% GST
        double grandTotal = basePrice + tax;

        // ================= BOOKING =================
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setTent(tent);
        booking.setCheckInDate(checkInDate);
        booking.setCheckOutDate(checkOutDate);
        booking.setAdults(request.getAdults());
        booking.setChildren(request.getChildren());
        booking.setTotalCost(grandTotal);
        booking.setStatus("CONFIRMED");

        Booking savedBooking = bookingRepository.save(booking);

        // ================= PAYMENT =================
        Payment payment = new Payment();
        payment.setBooking(savedBooking);
        payment.setTransactionId("TXN-" + UUID.randomUUID());
        payment.setAmount(grandTotal);
        payment.setPaymentMethod("ONLINE");
        payment.setPaymentStatus("SUCCESS");
        payment.setPaymentDate(new Date());

        paymentRepository.save(payment);
        savedBooking.setPayment(payment);

        return mapToBookingResponse(savedBooking);
    }

    // =====================================================
    // GET BOOKING BY ID (admin)
    // =====================================================
    public BookingResponse getBookingById(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found with ID: " + bookingId));
        return mapToBookingResponse(booking);
    }

    // =====================================================
    // GET BOOKING BY ID FOR USER (ownership check)
    // =====================================================
    public BookingResponse getBookingByIdForUser(String username, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (!booking.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You are not authorized to view this booking");
        }

        return mapToBookingResponse(booking);
    }

    // =====================================================
    // GET BOOKING ENTITY BY ID (for internal service use)
    // =====================================================
    public Booking getBookingEntityById(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found with ID: " + bookingId));
    }

    // =====================================================
    // RESCHEDULE BOOKING
    // =====================================================
    @Transactional
    public BookingResponse rescheduleBooking(String username, Long bookingId, BookingRequest request) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (!booking.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You are not authorized to modify this booking");
        }

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Cannot reschedule a cancelled booking");
        }

        // Check 24-hour restriction
        LocalDateTime now = LocalDateTime.now(ZoneId.systemDefault());
        LocalDateTime checkInDateTime = LocalDateTime.ofInstant(
                Instant.ofEpochMilli(booking.getCheckInDate().getTime()),
                ZoneId.systemDefault()
        );
        long hoursUntilCheckIn = java.time.Duration.between(now, checkInDateTime).toHours();
        
        if (hoursUntilCheckIn < 24) {
            throw new RuntimeException("Cannot reschedule booking within 24 hours of check-in time");
        }

        if (request.getCheckIn() == null || request.getCheckOut() == null) {
            throw new RuntimeException("New check-in and check-out dates are required");
        }

        // Past date check
        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        if (request.getCheckIn().isBefore(today)) {
            throw new RuntimeException("New check-in date cannot be in the past");
        }

        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new RuntimeException("Check-out must be after check-in");
        }

        Tent tent = booking.getTent();

        // Max occupancy check
        int totalGuests = (request.getAdults() != null ? request.getAdults() : 0) + 
                         (request.getChildren() != null ? request.getChildren() : 0);
        if (totalGuests > tent.getMaxOccupancy()) {
            throw new RuntimeException("Total guests (" + totalGuests + ") exceeds tent's maximum occupancy of " + tent.getMaxOccupancy());
        }

        // Convert LocalDate to Date for database queries
        Date newCheckInDate = Date.from(request.getCheckIn().atStartOfDay(ZoneId.systemDefault()).toInstant());
        Date newCheckOutDate = Date.from(request.getCheckOut().atStartOfDay(ZoneId.systemDefault()).toInstant());

        // Check overlaps (exclude current booking)
        List<Booking> tentBookings = bookingRepository.findByTentTentIdAndStatusIn(
            tent.getTentId(), 
            java.util.Arrays.asList("CONFIRMED", "CHECKED_IN")
        );
        
        boolean conflicting = tentBookings.stream()
                .filter(b -> !b.getBookingId().equals(bookingId)) // Exclude current booking
                .anyMatch(b -> {
                    // Check if new dates overlap with existing booking
                    return newCheckInDate.before(b.getCheckOutDate()) 
                        && newCheckOutDate.after(b.getCheckInDate());
                });

        if (conflicting) {
            throw new RuntimeException("Tent is already booked for the selected dates");
        }

        // Recalculate cost
        // Get old nights from existing booking dates
        Instant checkInInstant = Instant.ofEpochMilli(booking.getCheckInDate().getTime());
        Instant checkOutInstant = Instant.ofEpochMilli(booking.getCheckOutDate().getTime());
        LocalDate oldCheckInDate = checkInInstant.atZone(ZoneId.systemDefault()).toLocalDate();
        LocalDate oldCheckOutDate = checkOutInstant.atZone(ZoneId.systemDefault()).toLocalDate();
        
        long oldNights = ChronoUnit.DAYS.between(oldCheckInDate, oldCheckOutDate);
        long newNights = ChronoUnit.DAYS.between(request.getCheckIn(), request.getCheckOut());

        if (newNights <= 0) {
            throw new RuntimeException("Number of nights must be at least 1");
        }

        double oldCost = booking.getTotalCost();
        double pricePerNight = tent.getPricePerNight();
        
        // Calculate new total cost
        double newBasePrice = newNights * pricePerNight;
        double newTax = newBasePrice * 0.18; // 18% GST
        double newTotalCost = newBasePrice + newTax;

        booking.setCheckInDate(newCheckInDate);
        booking.setCheckOutDate(newCheckOutDate);
        booking.setAdults(request.getAdults());
        booking.setChildren(request.getChildren());
        booking.setTotalCost(newTotalCost);

        Booking saved = bookingRepository.save(booking);

        // Update payment based on cost comparison
        Payment payment = saved.getPayment();
        if (payment != null) {
            double currentPaymentAmount = payment.getAmount(); // Current money hotel has
            double currentRefundAmount = payment.getRefundAmount() != null ? payment.getRefundAmount() : 0.0;
            
            if (newNights > oldNights) {
                // Case A: Increased days - Customer pays extra for additional nights
                long extraNights = newNights - oldNights;
                double extraBasePrice = extraNights * pricePerNight;
                double extraTax = extraBasePrice * 0.18; // 18% GST on extra amount
                double extraAmount = extraBasePrice + extraTax;
                
                // Customer pays extra, add to payment amount
                payment.setAmount(currentPaymentAmount + extraAmount);
                payment.setPaymentStatus("SUCCESS"); // Set to SUCCESS (dummy payment system)
                payment.setPaymentDate(new Date()); // Update payment date
                // Refund amount stays same (no new refunds when increasing days)
                payment.setRefundAmount(currentRefundAmount);
            } else if (newNights < oldNights) {
                // Case B: Reduced days - Hotel refunds the savings to customer
                double refundThisTime = oldCost - newTotalCost; // Calculate refund for this reschedule
                
                // Deduct refund from payment amount (hotel gives money back)
                payment.setAmount(currentPaymentAmount - refundThisTime);
                
                // Add to cumulative refund amount (for historical tracking)
                payment.setRefundAmount(currentRefundAmount + refundThisTime);
                payment.setPaymentStatus("SUCCESS"); // Payment status remains success
            } else {
                // Case C: Same days - No change
                payment.setAmount(currentPaymentAmount); // Keep current payment amount
                payment.setPaymentStatus("SUCCESS"); // Payment status remains success
                payment.setRefundAmount(currentRefundAmount); // Keep existing refund
            }
            paymentRepository.save(payment);
        }

        // Update invoice if exists
        if (saved.getInvoice() != null) {
            Invoice invoice = saved.getInvoice();
            
            if (newNights > oldNights) {
                // For increased days, invoice shows current payment amount
                invoice.setTotalAmount(payment.getAmount());
                // Calculate tax from payment amount
                double invoiceBase = payment.getAmount() / 1.18;
                double invoiceTax = payment.getAmount() - invoiceBase;
                invoice.setTaxes(invoiceTax);
            } else {
                // For reduced/same days, invoice shows new calculated cost
                invoice.setTotalAmount(newTotalCost);
                invoice.setTaxes(newTax);
            }
            invoice.setInvoiceDate(new Date());
        }

        return mapToBookingResponse(saved);
    }

    @Transactional
    public void cancelBookingForUser(String username, Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (!booking.getUser().getUsername().equals(username)) {
            throw new RuntimeException("Unauthorized access");
        }

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Booking already cancelled");
        }

        Payment payment = paymentRepository.findByBooking_BookingId(bookingId)
                .orElseThrow(() -> new RuntimeException("Payment not found"));

        Invoice invoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (invoice == null) {
            throw new RuntimeException("Invoice not found");
        }

        Instant checkInInstant = Instant.ofEpochMilli(booking.getCheckInDate().getTime());
        long hoursBeforeCheckIn = ChronoUnit.HOURS.between(Instant.now(), checkInInstant);

        double baseAmount = invoice.getTotalAmount() - invoice.getTaxes();
        double taxAmount = invoice.getTaxes();
        double refundAmount = 0.0;
        double cancellationCharge = 0.0;

        if (hoursBeforeCheckIn >= 48) {
            // Full refund (100%)
            payment.setPaymentStatus("REFUNDED_FULL");
            refundAmount = baseAmount + taxAmount; // Refund everything
            cancellationCharge = 0.0;
        } else if (hoursBeforeCheckIn >= 24) {
            // Partial refund (50% of base amount + proportional tax)
            payment.setPaymentStatus("REFUNDED_PARTIAL");
            double refundBase = baseAmount * 0.5;
            double refundTax = taxAmount * 0.5;
            refundAmount = refundBase + refundTax;
            
            double chargeBase = baseAmount * 0.5;
            double chargeTax = taxAmount * 0.5;
            cancellationCharge = chargeBase + chargeTax;
        } else {
            // No refund (hotel keeps everything)
            payment.setPaymentStatus("NO_REFUND");
            refundAmount = 0.0;
            cancellationCharge = baseAmount + taxAmount;
        }

        payment.setRefundAmount(refundAmount);
        payment.setCancellationCharge(cancellationCharge);
        paymentRepository.save(payment);

        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);

        Tent tent = booking.getTent();
        if (tent != null) {
            tent.setAvailabilityStatus("AVAILABLE");
            roomRepository.save(tent);
        }
    }

    // ==================================================
    // USER BOOKINGS - PAGINATED (DTO)
    // ==================================================
    public Page<BookingResponse> getUserBookingsPaginated(String username, Pageable pageable) {
        return bookingRepository.findByUserUsername(username, pageable).map(this::mapToBookingResponse);
    }

    // ==================================================
    // ALL BOOKINGS - PAGINATED (DTO)
    // ==================================================
    public Page<BookingResponse> getAllBookingsPaginated(Pageable pageable) {
        return bookingRepository.findAll(pageable).map(this::mapToBookingResponse);
    }

    // ==================================================
    // SEARCH AND FILTER BOOKINGS
    // ==================================================
    public Page<BookingResponse> searchAndFilterBookings(
            String search,
            String status,
            String roomType,
            String startDate,
            String endDate,
            Pageable pageable) {

        List<Booking> allBookings = bookingRepository.findAll();

        List<Booking> filteredBookings = allBookings.stream()
                .filter(booking -> {
                    if (search != null && !search.trim().isEmpty()) {
                        String searchLower = search.toLowerCase();
                        boolean matchesSearch = booking.getUser().getUsername().toLowerCase().contains(searchLower)
                                || booking.getTent().getTentNumber().toLowerCase().contains(searchLower)
                                || booking.getUser().getName().toLowerCase().contains(searchLower);
                        if (!matchesSearch)
                            return false;
                    }

                    if (status != null && !status.trim().isEmpty()) {
                        if (!booking.getStatus().equalsIgnoreCase(status)) {
                            return false;
                        }
                    }

                    if (roomType != null && !roomType.trim().isEmpty()) {
                        if (!booking.getTent().getTentType().equalsIgnoreCase(roomType)) {
                            return false;
                        }
                    }

                    if (startDate != null && !startDate.trim().isEmpty()) {
                        try {
                            LocalDate filterStartDate = LocalDate.parse(startDate);
                            
                            if (booking.getCheckInDate() == null || booking.getCheckOutDate() == null) {
                                return true;
                            }
                            
                            LocalDate bookingCheckIn = new java.util.Date(booking.getCheckInDate().getTime())
                                    .toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                            LocalDate bookingCheckOut = new java.util.Date(booking.getCheckOutDate().getTime())
                                    .toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                            
                            if (endDate != null && !endDate.trim().isEmpty()) {
                                LocalDate filterEndDate = LocalDate.parse(endDate);
                                boolean isWithinRange = !bookingCheckIn.isBefore(filterStartDate) && 
                                                       !bookingCheckOut.isAfter(filterEndDate);
                                if (!isWithinRange) {
                                    return false;
                                }
                            } else {
                                if (bookingCheckIn.isBefore(filterStartDate)) {
                                    return false;
                                }
                            }
                        } catch (Exception e) {
                            // Skip bookings with date parsing errors
                        }
                    } else if (endDate != null && !endDate.trim().isEmpty()) {
                        try {
                            if (booking.getCheckOutDate() == null) {
                                return true;
                            }
                            
                            LocalDate filterEndDate = LocalDate.parse(endDate);
                            LocalDate bookingCheckOut = new java.util.Date(booking.getCheckOutDate().getTime())
                                    .toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
                            if (bookingCheckOut.isAfter(filterEndDate)) {
                                return false;
                            }
                        } catch (Exception e) {
                            // Skip bookings with date parsing errors
                        }
                    }

                    return true;
                })
                .collect(java.util.stream.Collectors.toList());

        List<BookingResponse> bookingResponses = filteredBookings.stream()
                .map(this::mapToBookingResponse)
                .collect(java.util.stream.Collectors.toList());

        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), bookingResponses.size());
        
        List<BookingResponse> pagedBookings = start >= bookingResponses.size() ? 
                new java.util.ArrayList<>() : bookingResponses.subList(start, end);

        return new org.springframework.data.domain.PageImpl<>(
                pagedBookings,
                pageable,
                bookingResponses.size());
    }

    // ==================================================
    // UPDATE BOOKING (ADMIN)
    // ==================================================
    @Transactional
    public BookingResponse updateBookingByAdmin(Long bookingId, BookingRequest request) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Cannot edit a cancelled booking");
        }
        if ("CHECKED_OUT".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Cannot edit a checked-out booking");
        }

        if (request.getRoomId() != null && !request.getRoomId().equals(booking.getTent().getTentId())) {
            Tent newTent = roomRepository.findById(request.getRoomId())
                    .orElseThrow(() -> new RuntimeException("New tent not found"));

            Date checkInDate = request.getCheckIn() != null ? 
                    Date.from(request.getCheckIn().atStartOfDay(ZoneId.systemDefault()).toInstant()) : 
                    booking.getCheckInDate();
            Date checkOutDate = request.getCheckOut() != null ? 
                    Date.from(request.getCheckOut().atStartOfDay(ZoneId.systemDefault()).toInstant()) : 
                    booking.getCheckOutDate();

            List<Booking> tentBookings = bookingRepository.findByTentTentIdAndStatusIn(
                newTent.getTentId(), 
                java.util.Arrays.asList("CONFIRMED", "CHECKED_IN")
            );
            
            boolean conflicting = tentBookings.stream()
                    .filter(b -> !b.getBookingId().equals(bookingId))
                    .anyMatch(b -> checkInDate.before(b.getCheckOutDate()) 
                            && checkOutDate.after(b.getCheckInDate()));

            if (conflicting) {
                throw new RuntimeException("New tent is not available for the selected dates");
            }

            booking.setTent(newTent);
        }

        if (request.getCheckIn() != null && request.getCheckOut() != null) {
            LocalDate today = LocalDate.now(ZoneId.systemDefault());
            if (request.getCheckIn().isBefore(today)) {
                throw new RuntimeException("Check-in date cannot be in the past");
            }

            if (!request.getCheckOut().isAfter(request.getCheckIn())) {
                throw new RuntimeException("Check-out must be after check-in");
            }

            Date newCheckInDate = Date.from(request.getCheckIn().atStartOfDay(ZoneId.systemDefault()).toInstant());
            Date newCheckOutDate = Date.from(request.getCheckOut().atStartOfDay(ZoneId.systemDefault()).toInstant());

            List<Booking> tentBookings = bookingRepository.findByTentTentIdAndStatusIn(
                booking.getTent().getTentId(), 
                java.util.Arrays.asList("CONFIRMED", "CHECKED_IN")
            );
            
            boolean conflicting = tentBookings.stream()
                    .filter(b -> !b.getBookingId().equals(bookingId))
                    .anyMatch(b -> newCheckInDate.before(b.getCheckOutDate()) 
                            && newCheckOutDate.after(b.getCheckInDate()));

            if (conflicting) {
                throw new RuntimeException("Tent is already booked for the selected dates");
            }

            booking.setCheckInDate(newCheckInDate);
            booking.setCheckOutDate(newCheckOutDate);

            long nights = ChronoUnit.DAYS.between(request.getCheckIn(), request.getCheckOut());
            if (nights <= 0) {
                throw new RuntimeException("Number of nights must be at least 1");
            }

            double basePrice = nights * booking.getTent().getPricePerNight();
            double tax = basePrice * 0.18;
            double grandTotal = basePrice + tax;
            booking.setTotalCost(grandTotal);

            // Update payment amount
            Payment payment = booking.getPayment();
            if (payment != null) {
                payment.setAmount(grandTotal);
                paymentRepository.save(payment);
            }

            // Update invoice to match new booking cost
            Invoice invoice = booking.getInvoice();
            if (invoice != null) {
                invoice.setTotalAmount(grandTotal);
                invoice.setTaxes(tax);
                invoice.setInvoiceDate(new Date());
                invoiceRepository.save(invoice);
            }
        }

        if (request.getAdults() != null) {
            booking.setAdults(request.getAdults());
        }
        if (request.getChildren() != null) {
            booking.setChildren(request.getChildren());
        }

        int totalGuests = booking.getAdults() + booking.getChildren();
        if (totalGuests > booking.getTent().getMaxOccupancy()) {
            throw new RuntimeException("Total guests (" + totalGuests + ") exceeds tent's maximum occupancy of " + booking.getTent().getMaxOccupancy());
        }

        Booking saved = bookingRepository.save(booking);
        return mapToBookingResponse(saved);
    }

    // ==================================================
    // UPDATE STATUS
    // ==================================================
    public BookingResponse updateBookingStatus(Long id, String status) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        booking.setStatus(status);
        if("CHECKED_OUT".equalsIgnoreCase(status)) {
            Tent tent = booking.getTent();
            Payment payment = booking.getPayment();
            if (payment != null) {
                payment.setPaymentStatus("COMPLETED");
                payment.setRefundAmount(0.0);
                paymentRepository.save(payment);
            }

            if (tent != null) {
                tent.setAvailabilityStatus("AVAILABLE");
                roomRepository.save(tent);
            }

        }
        return mapToBookingResponse(bookingRepository.save(booking));
    }

    @Transactional
    public void cancelBookingByAdmin(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Booking already cancelled");
        }

        // Prevent cancellation of checked-in or checked-out bookings
        if ("CHECKED_IN".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Cannot cancel a booking that is currently checked-in");
        }

        if ("CHECKED_OUT".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Cannot cancel a completed booking");
        }

        Payment payment = paymentRepository.findByBooking_BookingId(bookingId)
                .orElseThrow(() -> new RuntimeException("Payment not found"));

        Invoice invoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (invoice == null) {
            throw new RuntimeException("Invoice not found");
        }

        Instant checkInInstant = Instant.ofEpochMilli(booking.getCheckInDate().getTime());
        long hoursBeforeCheckIn = ChronoUnit.HOURS.between(Instant.now(), checkInInstant);

        double baseAmount = invoice.getTotalAmount() - invoice.getTaxes();
        double taxAmount = invoice.getTaxes();
        double refundAmount = 0.0;
        double cancellationCharge = 0.0;

        if (hoursBeforeCheckIn >= 48) {
            // Full refund (100%)
            payment.setPaymentStatus("REFUNDED_FULL");
            refundAmount = baseAmount + taxAmount; // Refund everything
            cancellationCharge = 0.0;
        } else if (hoursBeforeCheckIn >= 24) {
            // Partial refund (50% of base amount + proportional tax)
            payment.setPaymentStatus("REFUNDED_PARTIAL");
            double refundBase = baseAmount * 0.5;
            double refundTax = taxAmount * 0.5;
            refundAmount = refundBase + refundTax;
            
            double chargeBase = baseAmount * 0.5;
            double chargeTax = taxAmount * 0.5;
            cancellationCharge = chargeBase + chargeTax;
        } else {
            // No refund (hotel keeps everything)
            payment.setPaymentStatus("NO_REFUND");
            refundAmount = 0.0;
            cancellationCharge = baseAmount + taxAmount;
        }

        payment.setRefundAmount(refundAmount);
        payment.setCancellationCharge(cancellationCharge);
        paymentRepository.save(payment);

        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);

        Tent tent = booking.getTent();
        if (tent != null) {
            tent.setAvailabilityStatus("AVAILABLE");
            roomRepository.save(tent);
        }
    }

    @Transactional
    public void deleteBookingPermanently(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        // Only allow deletion of CHECKED_OUT or CANCELLED bookings
        if (!"CHECKED_OUT".equalsIgnoreCase(booking.getStatus()) && 
            !"CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Can only delete CHECKED_OUT or CANCELLED bookings");
        }

        // Delete associated records first (due to foreign key constraints)
        // Delete invoice if exists
        if (booking.getInvoice() != null) {
            invoiceRepository.delete(booking.getInvoice());
        }

        // Delete payment if exists
        paymentRepository.findByBooking_BookingId(bookingId).ifPresent(payment -> {
            paymentRepository.delete(payment);
        });

        // Delete complaints associated with this booking
        complaintRepository.findByBookingBookingId(bookingId).forEach(complaint -> {
            complaintRepository.delete(complaint);
        });

        // Finally delete the booking
        bookingRepository.delete(booking);
    }

    // ==================================================
    // ENTITY → DTO MAPPER
    // ==================================================
    public BookingResponse mapToBookingResponse(Booking booking) {
        return new BookingResponse(
                booking.getBookingId(),
                booking.getUser().getUsername(),
                booking.getTent().getTentId(),
                booking.getTent().getTentNumber(),
                booking.getTent().getTentType(),
                booking.getTent().getLocation(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                booking.getAdults(),
                booking.getChildren(),
                booking.getPayment() != null ? booking.getPayment().getPaymentMethod() : "N/A",
                booking.getPayment() != null ? booking.getPayment().getPaymentStatus() : "N/A",
                booking.getTotalCost(),
                booking.getStatus(),
                booking.getInvoice() != null ? booking.getInvoice().getInvoiceId() : null);
    }

    // ==================================================
    // GET ACTIVE BOOKINGS FOR COMPLAINT (CHECKED_IN ONLY)
    // ==================================================
    public Page<BookingResponse> getActiveBookingsForUser(String username, Pageable pageable) {
        List<String> statuses = java.util.Arrays.asList("CHECKED_IN");
        return bookingRepository.findByUserUsernameAndStatusIn(username, statuses, pageable)
                .map(this::mapToBookingResponse);
    }
}
