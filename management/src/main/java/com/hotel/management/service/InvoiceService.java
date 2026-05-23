package com.hotel.management.service;

import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Invoice;
import com.hotel.management.entity.Payment;
import com.hotel.management.repository.InvoiceRepository;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.dto.Invoice.InvoiceResponse;
import com.hotel.management.dto.Invoice.InvoiceUpdateRequest;

import java.io.ByteArrayOutputStream;
import java.text.SimpleDateFormat;

@Service
@RequiredArgsConstructor
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final BookingService bookingService;

    // ===================================================
    // GENERATE INVOICE FROM BOOKING
    // ===================================================
    public InvoiceResponse generateInvoice(String username, Long bookingId) {
        // Get the booking
        BookingResponse bookingResponse = bookingService.getBookingByIdForUser(username, bookingId);
        Booking booking = bookingService.getBookingEntityById(bookingId);
        
        // Check if invoice already exists
        Invoice existingInvoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (existingInvoice != null) {
            return mapToInvoiceResponse(existingInvoice);
        }
        
        // Create new invoice
        Invoice invoice = new Invoice();
        invoice.setBooking(booking);
        invoice.setInvoiceNumber("INV-" + System.currentTimeMillis());
        invoice.setInvoiceDate(new java.util.Date());
        invoice.setTotalAmount(bookingResponse.getTotalCost());
        
        // Calculate taxes (18% GST)
        double baseAmount = bookingResponse.getTotalCost() / 1.18;
        double taxes = bookingResponse.getTotalCost() - baseAmount;
        invoice.setTaxes(taxes);
        
        invoice.setRoomNumber(booking.getTent().getTentNumber());
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        return mapToInvoiceResponse(savedInvoice);
    }

    // ===================================================
    // GET INVOICE BY BOOKING ID (admin)
    // ===================================================
    public InvoiceResponse getInvoiceByBookingId(Long bookingId) {
        Invoice invoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (invoice == null)
            throw new RuntimeException("Invoice not found");
        return mapToInvoiceResponse(invoice);
    }

    // ===================================================
    // GET INVOICE FOR USER (ownership check)
    // ===================================================
    public InvoiceResponse getInvoiceByBookingId(String username, Long bookingId) {
        Invoice invoice = invoiceRepository
                .findByBookingBookingIdAndBookingUserUsername(bookingId, username)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));
        return mapToInvoiceResponse(invoice);
    }

    // ===================================================
    // GET ALL INVOICES (paginated) — Admin
    // ===================================================
    public Page<InvoiceResponse> getAllInvoices(Pageable pageable) {
        return invoiceRepository.findAll(pageable).map(this::mapToInvoiceResponse);
    }

    // ===================================================
    // SEARCH INVOICES — Admin
    // ===================================================
    public Page<InvoiceResponse> searchInvoices(String invoiceNumber, String username, Long bookingId, Pageable pageable) {
        if (invoiceNumber != null && !invoiceNumber.isEmpty()) {
            Invoice invoice = invoiceRepository.findByInvoiceNumber(invoiceNumber);
            if (invoice != null) {
                return new org.springframework.data.domain.PageImpl<>(
                    java.util.Collections.singletonList(mapToInvoiceResponse(invoice)),
                    pageable,
                    1
                );
            }
            return Page.empty(pageable);
        }
        
        if (username != null && !username.isEmpty()) {
            return invoiceRepository.findByBookingUserUsernameContainingIgnoreCase(username, pageable)
                .map(this::mapToInvoiceResponse);
        }
        
        if (bookingId != null) {
            Invoice invoice = invoiceRepository.findByBookingBookingId(bookingId);
            if (invoice != null) {
                return new org.springframework.data.domain.PageImpl<>(
                    java.util.Collections.singletonList(mapToInvoiceResponse(invoice)),
                    pageable,
                    1
                );
            }
            return Page.empty(pageable);
        }
        
        return getAllInvoices(pageable);
    }

    // ===================================================
    // GET INVOICE BY ID — Admin
    // ===================================================
    public InvoiceResponse getInvoiceById(Long invoiceId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
            .orElseThrow(() -> new RuntimeException("Invoice not found"));
        return mapToInvoiceResponse(invoice);
    }

    // ===================================================
    // GENERATE INVOICE FOR BOOKING — Admin
    // ===================================================
    public InvoiceResponse generateInvoiceForBooking(Long bookingId) {
        Booking booking = bookingService.getBookingEntityById(bookingId);
        
        // Check if invoice already exists
        Invoice existingInvoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (existingInvoice != null) {
            throw new RuntimeException("Invoice already exists for this booking");
        }
        
        // Create new invoice
        Invoice invoice = new Invoice();
        invoice.setBooking(booking);
        invoice.setInvoiceNumber("INV-" + System.currentTimeMillis());
        invoice.setInvoiceDate(new java.util.Date());
        invoice.setTotalAmount(booking.getTotalCost());
        
        // Calculate taxes (18% GST)
        double baseAmount = booking.getTotalCost() / 1.18;
        double taxes = booking.getTotalCost() - baseAmount;
        invoice.setTaxes(taxes);
        
        invoice.setRoomNumber(booking.getTent().getTentNumber());
        
        Invoice savedInvoice = invoiceRepository.save(invoice);
        return mapToInvoiceResponse(savedInvoice);
    }

    // ===================================================
    // UPDATE INVOICE — Admin
    // ===================================================
    public InvoiceResponse updateInvoice(Long invoiceId, InvoiceUpdateRequest request) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
            .orElseThrow(() -> new RuntimeException("Invoice not found"));
        
        Booking booking = invoice.getBooking();
        Payment payment = booking.getPayment();
        
        if (request.getTotalAmount() != null) {
            invoice.setTotalAmount(request.getTotalAmount());
            
            // Update booking totalCost to match invoice
            booking.setTotalCost(request.getTotalAmount());
            
            // Update payment amount to match invoice
            if (payment != null) {
                payment.setAmount(request.getTotalAmount());
            }
        }
        
        if (request.getTaxes() != null) {
            invoice.setTaxes(request.getTaxes());
        }
        
        // Update invoice date to reflect modification
        invoice.setInvoiceDate(new java.util.Date());
        
        Invoice updatedInvoice = invoiceRepository.save(invoice);
        return mapToInvoiceResponse(updatedInvoice);
    }

    // ===================================================
    // GENERATE INVOICE PDF (returns byte array)
    // ===================================================
    public byte[] generateInvoicePdf(String username, Long bookingId) {

        Invoice invoice = invoiceRepository
                .findByBookingBookingIdAndBookingUserUsername(bookingId, username)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        return generatePdfFromInvoice(invoice);
    }

    // ===================================================
    // GENERATE INVOICE PDF FOR ADMIN (no username check)
    // ===================================================
    public byte[] generateInvoicePdfForAdmin(Long bookingId) {
        Invoice invoice = invoiceRepository.findByBookingBookingId(bookingId);
        if (invoice == null) {
            throw new RuntimeException("Invoice not found for booking ID: " + bookingId);
        }
        return generatePdfFromInvoice(invoice);
    }

    // ===================================================
    // COMMON PDF GENERATION LOGIC
    // ===================================================
    private byte[] generatePdfFromInvoice(Invoice invoice) {
        Booking booking = invoice.getBooking();
        SimpleDateFormat sdf = new SimpleDateFormat("dd-MM-yyyy");

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 50, 50, 70, 50);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            // ---- Fonts ----
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 11);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11);

            Paragraph title = new Paragraph("AuroraHeights Hotel", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            doc.add(title);

            doc.add(new Paragraph(" "));

            // ---- Invoice Info ----
            doc.add(new Paragraph("Invoice Number : " + invoice.getInvoiceNumber(), headerFont));
            doc.add(new Paragraph(
                    "Invoice Date   : "
                            + (invoice.getInvoiceDate() != null ? sdf.format(invoice.getInvoiceDate()) : "N/A"),
                    normalFont));
            doc.add(new Paragraph(" "));

            // ---- Guest Info ----
            doc.add(new Paragraph("Guest Details", headerFont));
            doc.add(new Paragraph("Name     : " + booking.getUser().getName(), normalFont));
            doc.add(new Paragraph("Username : " + booking.getUser().getUsername(), normalFont));
            doc.add(new Paragraph("Email    : " + booking.getUser().getEmail(), normalFont));
            doc.add(new Paragraph(" "));

            // ---- Room Info ----
            doc.add(new Paragraph("Room Details", headerFont));
            doc.add(new Paragraph("Room Number : " + booking.getTent().getTentNumber(), normalFont));
            doc.add(new Paragraph("Room Type   : " + booking.getTent().getTentType(), normalFont));
            doc.add(new Paragraph("Check-In    : " + sdf.format(booking.getCheckInDate()), normalFont));
            doc.add(new Paragraph("Check-Out   : " + sdf.format(booking.getCheckOutDate()), normalFont));
            doc.add(new Paragraph("Adults      : " + booking.getAdults(), normalFont));
            doc.add(new Paragraph("Children    : " + booking.getChildren(), normalFont));
            doc.add(new Paragraph(" "));

            // ---- Payment Summary ----
            doc.add(new Paragraph("Payment Summary", headerFont));
            double taxes = invoice.getTaxes() != null ? invoice.getTaxes() : 0;
            double total = invoice.getTotalAmount() != null ? invoice.getTotalAmount() : 0;
            double base = total - taxes;

            doc.add(new Paragraph("Base Amount  : Rs. " + String.format("%.2f", base), normalFont));
            doc.add(new Paragraph("Tax (18% GST): Rs. " + String.format("%.2f", taxes), normalFont));
            doc.add(new Paragraph("Total Amount : Rs. " + String.format("%.2f", total), boldFont));
            
            // Get payment details
            Payment payment = booking.getPayment();
            
            // Check if booking is cancelled and show cancellation/refund details
            if (payment != null && "CANCELLED".equalsIgnoreCase(booking.getStatus())) {
                doc.add(new Paragraph(" "));
                doc.add(new Paragraph("Cancellation Details", headerFont));
                
                Font greenFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new java.awt.Color(0, 153, 0));
                Font redFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new java.awt.Color(204, 0, 0));
                
                doc.add(new Paragraph("Amount Paid         : Rs. " + String.format("%.2f", payment.getAmount()), normalFont));
                
                // Show refund amount if exists
                if (payment.getRefundAmount() != null && payment.getRefundAmount() > 0) {
                    doc.add(new Paragraph("Refund Amount       : Rs. " + String.format("%.2f", payment.getRefundAmount()), greenFont));
                }
                
                // Show cancellation charge if exists
                if (payment.getCancellationCharge() != null && payment.getCancellationCharge() > 0) {
                    doc.add(new Paragraph("Cancellation Charge : Rs. " + String.format("%.2f", payment.getCancellationCharge()), redFont));
                }
                
                // Show payment status
                String paymentStatus = payment.getPaymentStatus();
                if ("REFUNDED_FULL".equals(paymentStatus)) {
                    doc.add(new Paragraph("Refund Status       : Full Refund (100%)", greenFont));
                } else if ("REFUNDED_PARTIAL".equals(paymentStatus)) {
                    doc.add(new Paragraph("Refund Status       : Partial Refund (50%)", normalFont));
                } else if ("NO_REFUND".equals(paymentStatus)) {
                    doc.add(new Paragraph("Refund Status       : No Refund", redFont));
                }
            }
            // Show refund amount for rescheduled bookings with reduced days
            else if (payment != null && payment.getRefundAmount() != null && payment.getRefundAmount() > 0) {
                doc.add(new Paragraph(" "));
                doc.add(new Paragraph("Reschedule Details", headerFont));
                Font greenFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new java.awt.Color(0, 153, 0));
                doc.add(new Paragraph("Original Amount Paid : Rs. " + String.format("%.2f", payment.getAmount() + payment.getRefundAmount()), normalFont));
                doc.add(new Paragraph("New Total Amount     : Rs. " + String.format("%.2f", total), normalFont));
                doc.add(new Paragraph("Refund Amount        : Rs. " + String.format("%.2f", payment.getRefundAmount()), greenFont));
                doc.add(new Paragraph("Current Payment      : Rs. " + String.format("%.2f", payment.getAmount()), boldFont));
            }
            
            doc.add(new Paragraph("Status      : " + booking.getStatus(), normalFont));

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Thank you for choosing AuroraHeights! We hope to see you again.", normalFont));

            doc.close();
            return baos.toByteArray();

        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PDF: " + e.getMessage(), e);
        }
    }

    // ===================================================
    // MAPPER
    // ===================================================
    private InvoiceResponse mapToInvoiceResponse(Invoice invoice) {
        Booking booking = invoice.getBooking();
        BookingResponse bookingResponse = bookingService.mapToBookingResponse(booking);
        return new InvoiceResponse(
                invoice.getInvoiceId(),
                bookingResponse,
                invoice.getBooking().getUser().getUsername(),
                invoice.getInvoiceNumber(),
                invoice.getInvoiceDate(),
                invoice.getTotalAmount(),
                invoice.getTaxes(),
                invoice.getRoomNumber());
    }
}
