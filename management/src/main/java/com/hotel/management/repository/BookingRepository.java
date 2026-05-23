package com.hotel.management.repository;

import java.util.List;
import java.util.Date;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Tent;

public interface BookingRepository extends JpaRepository<Booking, Long> {

  List<Booking> findByUserUsername(String username);

  Page<Booking> findByUserUsername(String username, Pageable pageable);

  @Query("""
          SELECT b.tent.tentId
          FROM Booking b
          WHERE :today >= b.checkInDate
            AND :today < b.checkOutDate
      """)
  List<Long> findBookedTentIdsForToday(@Param("today") Date today);

  // 🔹 Count distinct tents occupied today (for dashboard)
  @Query("""
          SELECT COUNT(DISTINCT b.tent.tentId)
          FROM Booking b
          WHERE :today >= b.checkInDate
            AND :today < b.checkOutDate
            AND b.status != 'CANCELLED'
      """)
  long countOccupiedTentsForToday(@Param("today") Date today);

  // 🔹 Check if a tent has active bookings (used before delete)
  boolean existsByTentAndStatus(Tent tent, String status);

  @Query("""
          SELECT b.tent.tentId
          FROM Booking b
          WHERE b.checkInDate < :checkOut
            AND b.checkOutDate > :checkIn
      """)
  List<Long> findBookedTentIdsInDateRange(
      @Param("checkIn") Date checkIn,
      @Param("checkOut") Date checkOut);

  // 🔹 Count bookings for dashboard analytics (by check-in date)
  @Query("""
          SELECT COUNT(b)
          FROM Booking b
          WHERE b.checkInDate >= :startDate
            AND b.checkInDate < :endDate
      """)
  long countBookingsForDate(@Param("startDate") Date startDate, @Param("endDate") Date endDate);

  boolean existsByTentAndStatusAndCheckInDateLessThanAndCheckOutDateGreaterThan(Tent tent, String status,
      Date checkOutDate, Date checkInDate);

  // Dashboard: count total bookings
  long countByStatus(String status);

  // Dashboard: count bookings in a date range (using check-in date)
  @Query("""
          SELECT COUNT(b) FROM Booking b
          WHERE b.checkInDate >= :startDate AND b.checkInDate < :endDate
      """)
  long countBookingsInRange(@Param("startDate") Date startDate, @Param("endDate") Date endDate);

  // Dashboard: total revenue (sum of totalCost)
  @Query("SELECT COALESCE(SUM(b.totalCost), 0) FROM Booking b WHERE b.status != 'CANCELLED'")
  double sumTotalRevenue();

  // Dashboard: revenue in date range
  @Query("""
          SELECT COALESCE(SUM(b.totalCost), 0) FROM Booking b
          WHERE b.checkInDate >= :startDate AND b.checkInDate <= :endDate
            AND b.status != 'CANCELLED'
      """)
  double sumRevenueInRange(@Param("startDate") Date startDate, @Param("endDate") Date endDate);

  // Find active bookings for a specific tent (excluding cancelled)
  @Query("""
          SELECT b FROM Booking b
          WHERE b.tent.tentId = :tentId
            AND b.status != 'CANCELLED'
      """)
  List<Booking> findActiveBookingsByTentId(@Param("tentId") Long tentId);

  // Find bookings by tent and status (for conflict checking)
  List<Booking> findByTentTentIdAndStatusIn(Long tentId, List<String> statuses);

  // Find all bookings for a specific tent (for delete validation)
  List<Booking> findByTent(Tent tent);

  // Find bookings by user and status for complaint submission
  Page<Booking> findByUserUsernameAndStatusIn(String username, List<String> statuses, Pageable pageable);
}
