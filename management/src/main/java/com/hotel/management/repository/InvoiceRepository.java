package com.hotel.management.repository;

import java.util.Date;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.hotel.management.entity.Invoice;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Invoice findByBookingBookingId(Long bookingId);

    Optional<Invoice> findByBookingBookingIdAndBookingUserUsername(
            Long bookingId,
            String username);
    
    Invoice findByInvoiceNumber(String invoiceNumber);
    
    Page<Invoice> findByBookingUserUsernameContainingIgnoreCase(String username, Pageable pageable);
    
    // ===================================================
    // REVENUE CALCULATIONS BASED ON INVOICES
    // ===================================================
    
    /**
     * Calculate total revenue from all completed bookings
     * Revenue calculation:
     * - CHECKED_OUT: amount - taxes - refundAmount
     * - CANCELLED with NO_REFUND: amount - taxes (hotel kept everything)
     * - CANCELLED with REFUNDED_PARTIAL: cancellationCharge - (cancellationCharge * taxes / amount)
     */
    @Query("""
        SELECT COALESCE(SUM(
            CASE 
                WHEN b.status = 'CHECKED_OUT' THEN p.amount - COALESCE(i.taxes, 0) - COALESCE(p.refundAmount, 0)
                WHEN b.status = 'CANCELLED' AND p.paymentStatus = 'NO_REFUND' THEN p.amount - COALESCE(i.taxes, 0)
                WHEN b.status = 'CANCELLED' AND p.paymentStatus = 'REFUNDED_PARTIAL' THEN 
                    p.cancellationCharge - (p.cancellationCharge * COALESCE(i.taxes, 0) / NULLIF(p.amount, 0))
                ELSE 0
            END
        ), 0)
        FROM Invoice i
        JOIN i.booking b
        JOIN b.payment p
    """)
    double sumTotalRevenue();
    
    /**
     * Calculate revenue in a specific date range
     * Revenue calculation:
     * - CHECKED_OUT: amount - taxes - refundAmount
     * - CANCELLED with NO_REFUND: amount - taxes (hotel kept everything)
     * - CANCELLED with REFUNDED_PARTIAL: cancellationCharge - (cancellationCharge * taxes / amount)
     * Based on invoice date (when invoice was generated)
     */
    @Query("""
        SELECT COALESCE(SUM(
            CASE 
                WHEN b.status = 'CHECKED_OUT' THEN p.amount - COALESCE(i.taxes, 0) - COALESCE(p.refundAmount, 0)
                WHEN b.status = 'CANCELLED' AND p.paymentStatus = 'NO_REFUND' THEN p.amount - COALESCE(i.taxes, 0)
                WHEN b.status = 'CANCELLED' AND p.paymentStatus = 'REFUNDED_PARTIAL' THEN 
                    p.cancellationCharge - (p.cancellationCharge * COALESCE(i.taxes, 0) / NULLIF(p.amount, 0))
                ELSE 0
            END
        ), 0)
        FROM Invoice i
        JOIN i.booking b
        JOIN b.payment p
        WHERE i.invoiceDate >= :startDate 
        AND i.invoiceDate < :endDate
    """)
    double sumRevenueInRange(@Param("startDate") Date startDate, @Param("endDate") Date endDate);
}
