package com.hotel.management.service;

import com.hotel.management.dto.Tent.TentResponse;
import com.hotel.management.dto.Tent.TentAvailability;
import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Tent;
import com.hotel.management.repository.TentRepository;
import com.hotel.management.repository.BookingRepository;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SearchService {

    private final TentRepository tentRepository;
    private final BookingRepository bookingRepository;

    public Page<TentResponse> searchAvailableTents(TentAvailability request,
                                                   Pageable pageable) {

        Specification<Tent> spec = (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            // 🔍 tent number
            if (request.getTentNumber() != null && !request.getTentNumber().isBlank()) {
                predicates.add(cb.like(
                        cb.lower(root.get("tentNumber")),
                        "%" + request.getTentNumber().toLowerCase() + "%"));
            }

            // 🔍 tent type
            if (request.getTentType() != null && !request.getTentType().isBlank()) {
                predicates.add(cb.equal(root.get("tentType"), request.getTentType()));
            }

            // 🔍 location
            if (request.getLocation() != null && !request.getLocation().isBlank()) {
                predicates.add(cb.like(
                        cb.lower(root.get("location")),
                        "%" + request.getLocation().toLowerCase() + "%"));
            }

            // 🔍 price range
            if (request.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("pricePerNight"), request.getMinPrice()));
            }

            if (request.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(
                        root.get("pricePerNight"), request.getMaxPrice()));
            }

            // 🔍 occupancy - Calculate total guests (adults + children)
            if (request.getAdults() != null || request.getChildren() != null) {
                int adults = request.getAdults() != null ? request.getAdults() : 0;
                int children = request.getChildren() != null ? request.getChildren() : 0;
                int totalGuests = adults + children;
                
                if (totalGuests > 0) {
                    predicates.add(cb.greaterThanOrEqualTo(
                            root.get("maxOccupancy"), totalGuests));
                }
            } else if (request.getMaxOccupancy() != null) {
                // Fallback to maxOccupancy if adults/children not provided
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("maxOccupancy"), request.getMaxOccupancy()));
            }

            // 🔍 amenities
            if (request.getAmenities() != null && !request.getAmenities().isBlank()) {
                predicates.add(cb.like(
                        cb.lower(root.get("amenities")),
                        "%" + request.getAmenities().toLowerCase() + "%"));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        // 🔄 sorting
        Sort sort = Sort.unsorted();

        if (request.getSortDirection() != null) {
            sort = "DESC".equalsIgnoreCase(request.getSortDirection())
                    ? Sort.by("pricePerNight").descending()
                    : Sort.by("pricePerNight").ascending();
        }

        Pageable sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                sort
        );

        Page<Tent> tents = tentRepository.findAll(spec, sortedPageable);
        
        // Filter out tents with overlapping bookings if dates are provided
        if (request.getCheckIn() != null && request.getCheckOut() != null) {
            List<Tent> filteredTents = tents.getContent().stream()
                    .filter(tent -> !hasOverlappingBooking(tent.getTentId(), request.getCheckIn(), request.getCheckOut()))
                    .collect(Collectors.toList());
            
            return new PageImpl<>(
                    filteredTents.stream().map(this::mapToResponse).collect(Collectors.toList()),
                    sortedPageable,
                    filteredTents.size()
            );
        }

        return tents.map(this::mapToResponse);
    }
    
    private boolean hasOverlappingBooking(Long tentId, Date checkIn, Date checkOut) {
        List<Booking> overlappingBookings = bookingRepository.findAll().stream()
                .filter(b -> b.getTent().getTentId().equals(tentId))
                .filter(b -> "CONFIRMED".equals(b.getStatus()) || "CHECKED_IN".equals(b.getStatus()))
                .filter(b -> b.getCheckInDate().before(checkOut) && b.getCheckOutDate().after(checkIn))
                .collect(Collectors.toList());
        
        return !overlappingBookings.isEmpty();
    }

    // ✅ mapper
    private TentResponse mapToResponse(Tent tent) {
        // Get all active bookings for this tent using efficient query
        List<com.hotel.management.dto.Tent.BookedDateRange> bookedDates = 
                bookingRepository.findActiveBookingsByTentId(tent.getTentId()).stream()
                        .map(booking -> new com.hotel.management.dto.Tent.BookedDateRange(
                                booking.getBookingId(),
                                booking.getCheckInDate(),
                                booking.getCheckOutDate()
                        ))
                        .collect(Collectors.toList());

        return new TentResponse(
                tent.getTentId(),
                tent.getTentNumber(),
                tent.getTentType(),
                tent.getPricePerNight(),
                tent.getLocation(),
                tent.getMaxOccupancy(),
                tent.getAmenities(),
                tent.getAvailabilityStatus(),
                bookedDates
        );
    }
}
