package com.hotel.management.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.hotel.management.entity.Tent;

@Repository
public interface TentRepository
        extends JpaRepository<Tent, Long>, JpaSpecificationExecutor<Tent> {

    List<Tent> findByAvailabilityStatus(String availabilityStatus);

    List<Tent> findByTentType(String tentType);

    boolean existsByTentNumber(String tentNumber);

    Tent findByTentNumber(String tentNumber);

    Page<Tent> findAll(Pageable pageable);

    Page<Tent> findByTentIdNotIn(List<Long> tentIds, Pageable pageable);

    @Query("""
            SELECT t
            FROM Tent t
            WHERE t.maxOccupancy >= :guestCount
              AND t.tentId NOT IN :bookedTentIds
            """)
    Page<Tent> findAvailableTents(
            @Param("guestCount") int guestCount,
            @Param("bookedTentIds") List<Long> bookedTentIds,
            Pageable pageable);

    Page<Tent> findAllByMaxOccupancyGreaterThanEqual(
            Integer maxOccupancy,
            Pageable pageable);

    // Find tents that don't have any CONFIRMED or CHECKED_IN bookings overlapping with the given date range
    @Query("""
            SELECT t FROM Tent t
            WHERE t.maxOccupancy >= :guestCount
            AND t.tentId NOT IN (
                SELECT b.tent.tentId FROM Booking b
                WHERE (b.status = 'CONFIRMED' OR b.status = 'CHECKED_IN')
                AND b.checkInDate < :checkOut
                AND b.checkOutDate > :checkIn
            )
            """)
    Page<Tent> findAvailableTentsByDateRange(
            @Param("checkIn") java.util.Date checkIn,
            @Param("checkOut") java.util.Date checkOut,
            @Param("guestCount") int guestCount,
            Pageable pageable);

    List<Tent> findByTentNumberContainingIgnoreCaseOrTentTypeContainingIgnoreCase(
            String tentNumber,
            String tentType);

    long countByAvailabilityStatus(String status);
}
