package com.hotel.management.service;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.hotel.management.dto.Tent.TentRequest;
import com.hotel.management.dto.Tent.TentResponse;
import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Tent;
import com.hotel.management.repository.TentRepository;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;

import java.io.InputStreamReader;
import java.io.Reader;
import java.util.ArrayList;

import java.util.Date;
import java.util.HashSet;

import com.hotel.management.repository.BookingRepository;
import lombok.RequiredArgsConstructor;

/**
 * Service layer for Tent operations
 * Handles business logic + DTO mapping
 */
@Service
@RequiredArgsConstructor
public class TentService {

        private final TentRepository tentRepository;
        private final BookingRepository bookingRepository;

        // ==================================================
        // ADD TENT (Using TentRequest DTO)
        // ==================================================
        public TentResponse addTent(TentRequest request) {

                Tent tent = new Tent();

                tent.setTentNumber(request.getTentNumber());
                tent.setTentType(request.getTentType());
                tent.setPricePerNight(request.getPricePerNight());
                tent.setLocation(request.getLocation());
                tent.setMaxOccupancy(request.getMaxOccupancy());
                tent.setAmenities(request.getAmenities());
                // Default status when tent is created
                tent.setAvailabilityStatus(request.getAvailabilityStatus());
                if(tentRepository.existsByTentNumber(request.getTentNumber())) {
                        throw new RuntimeException("Tent number already exists");
                }

                Tent savedTent = tentRepository.save(tent);

                return mapToTentResponse(savedTent);
        }

        // EDIT TENT DETAILS
        public TentResponse updateTent(Long tentId, TentRequest request) {
                Tent tent = tentRepository.findById(tentId)
                                .orElseThrow(() -> new RuntimeException("Tent not found"));

                // Tent number stays immutable
                tent.setTentType(request.getTentType());
                tent.setPricePerNight(request.getPricePerNight());
                tent.setLocation(request.getLocation());
                tent.setMaxOccupancy(request.getMaxOccupancy());
                tent.setAmenities(request.getAmenities());
                tent.setAvailabilityStatus(request.getAvailabilityStatus());

                Tent updated = tentRepository.save(tent);
                return mapToTentResponse(updated);
        }

        // DELETE TENT
        public void deleteTent(Long tentId) {
                Tent tent = tentRepository.findById(tentId)
                                .orElseThrow(() -> new RuntimeException("Tent not found"));

                // Check if ANY bookings exist for this tent (regardless of status)
                List<Booking> tentBookings = bookingRepository.findByTent(tent);
                
                if (!tentBookings.isEmpty()) {
                        // Count active bookings
                        long activeBookings = tentBookings.stream()
                                .filter(b -> "CONFIRMED".equals(b.getStatus()) || "CHECKED_IN".equals(b.getStatus()))
                                .count();
                        
                        if (activeBookings > 0) {
                                throw new RuntimeException("Cannot delete tent with active bookings. Please cancel or complete all bookings first.");
                        } else {
                                throw new RuntimeException("Cannot delete tent with booking history. This tent has " + tentBookings.size() + " past booking(s) in the system.");
                        }
                }

                tentRepository.delete(tent);
        }

        // ==================================================
        // GET TENT BY ID
        // ==================================================
        public TentResponse getTentById(Long tentId) {
                Tent tent = tentRepository.findById(tentId)
                                .orElseThrow(() -> new RuntimeException("Tent not found with ID: " + tentId));
                return mapToTentResponse(tent);
        }

        // ==================================================
        // GET ALL TENTS (DTO)
        // ==================================================
        public List<TentResponse> getAllTents() {
                return tentRepository.findAll()
                                .stream()
                                .map(this::mapToTentResponse)
                                .collect(Collectors.toList());
        }

        // ==================================================
        // GET TENTS - PAGINATED (DTO)
        // ==================================================
        public Page<TentResponse> getAllTentsPaginated(Pageable pageable) {
                return tentRepository.findAll(pageable)
                                .map(this::mapToTentResponse);
        }

        // ==================================================
        // SEARCH AND FILTER TENTS
        // ==================================================
        public Page<TentResponse> searchAndFilterTents(
                        String search,
                        String tentType,
                        String location,
                        Double minPrice,
                        Double maxPrice,
                        String availabilityStatus,
                        String amenities,
                        Integer maxOccupancy,
                        String dateStr,
                        Pageable pageable) {

                // Get ALL tents first (without pagination)
                List<Tent> allTents = tentRepository.findAll();

                // Apply filters
                List<Tent> filteredTents = allTents.stream()
                                .filter(tent -> {
                                        // Search filter (tent number or type)
                                        if (search != null && !search.trim().isEmpty()) {
                                                String searchLower = search.toLowerCase();
                                                boolean matchesSearch = tent.getTentNumber().toLowerCase().contains(searchLower)
                                                                || tent.getTentType().toLowerCase().contains(searchLower);
                                                if (!matchesSearch)
                                                        return false;
                                        }

                                        // Tent type filter
                                        if (tentType != null && !tentType.trim().isEmpty()) {
                                                if (!tent.getTentType().equalsIgnoreCase(tentType)) {
                                                        return false;
                                                }
                                        }

                                        // Location filter
                                        if (location != null && !location.trim().isEmpty()) {
                                                if (tent.getLocation() == null || !tent.getLocation().toLowerCase().contains(location.toLowerCase())) {
                                                        return false;
                                                }
                                        }

                                        // Price range filter
                                        if (minPrice != null && tent.getPricePerNight() < minPrice) {
                                                return false;
                                        }
                                        if (maxPrice != null && tent.getPricePerNight() > maxPrice) {
                                                return false;
                                        }

                                        // Availability status filter
                                        if (availabilityStatus != null && !availabilityStatus.trim().isEmpty()) {
                                                if (!tent.getAvailabilityStatus().equalsIgnoreCase(availabilityStatus)) {
                                                        return false;
                                                }
                                        }

                                        // Amenities filter
                                        if (amenities != null && !amenities.trim().isEmpty()) {
                                                String amenitiesLower = amenities.toLowerCase();
                                                if (!tent.getAmenities().toLowerCase().contains(amenitiesLower)) {
                                                        return false;
                                                }
                                        }

                                        // Max occupancy filter
                                        if (maxOccupancy != null && tent.getMaxOccupancy() < maxOccupancy) {
                                                return false;
                                        }

                                        return true;
                                })
                                .collect(Collectors.toList());

                // Date availability filter (if date is provided)
                if (dateStr != null && !dateStr.trim().isEmpty()) {
                        try {
                                java.time.LocalDate localDate = java.time.LocalDate.parse(dateStr);
                                Date checkDate = Date.from(localDate.atStartOfDay(java.time.ZoneId.systemDefault()).toInstant());
                                
                                // Get booked tent IDs for the specified date
                                List<Long> bookedTentIds = bookingRepository.findBookedTentIdsForToday(checkDate);
                                
                                // Filter out booked tents
                                filteredTents = filteredTents.stream()
                                                .filter(tent -> !bookedTentIds.contains(tent.getTentId()))
                                                .collect(Collectors.toList());
                        } catch (Exception e) {
                                // Invalid date format, skip date filter
                        }
                }

                // Convert to TentResponse DTOs
                List<TentResponse> tentResponses = filteredTents.stream()
                                .map(this::mapToTentResponse)
                                .collect(Collectors.toList());

                // Apply pagination manually
                int start = (int) pageable.getOffset();
                int end = Math.min((start + pageable.getPageSize()), tentResponses.size());
                
                List<TentResponse> pagedTents = start >= tentResponses.size() ? 
                        new ArrayList<>() : tentResponses.subList(start, end);

                // Create a new Page with filtered and paginated results
                return new org.springframework.data.domain.PageImpl<>(
                                pagedTents,
                                pageable,
                                tentResponses.size());
        }

        // ==================================================
        // GET AVAILABLE TENTS ONLY
        // ==================================================
        public List<TentResponse> getAvailableTents() {
                return tentRepository.findByAvailabilityStatus("AVAILABLE")
                                .stream()
                                .map(this::mapToTentResponse)
                                .collect(Collectors.toList());
        }

        // ==================================================
        // UPDATE TENT STATUS
        // ==================================================
        public TentResponse updateTentStatus(Long tentId, String status) {

                Tent tent = tentRepository.findById(tentId)
                                .orElseThrow(() -> new RuntimeException("Tent not found"));

                tent.setAvailabilityStatus(status);

                Tent updatedTent = tentRepository.save(tent);
                return mapToTentResponse(updatedTent);
        }

        public Page<TentResponse> getAvailableTents(Pageable pageable) {
                // Show all tents with their booked dates
                // Frontend will handle date validation
                return tentRepository.findAll(pageable)
                                .map(this::mapToTentResponse);
        }

        // Search available tents by check-in/check-out dates and occupancy
        public Page<TentResponse> searchAvailableTents(
                        Date checkIn,
                        Date checkOut,
                        Integer adults,
                        Integer children,
                        Pageable pageable) {

                int totalGuests = adults + children;

                // Use the new query that excludes tents with overlapping bookings
                return tentRepository
                                .findAvailableTentsByDateRange(checkIn, checkOut, totalGuests, pageable)
                                .map(this::mapToTentResponse);
        }

        @Transactional
        public List<TentResponse> uploadTentsFromCsv(MultipartFile file) {

                if (file.isEmpty()) {
                        throw new RuntimeException("CSV file is empty");
                }

                List<Tent> tents = new ArrayList<>();
                Set<String> processedTentNumbers = new HashSet<>(); // prevent CSV duplicates

                try (Reader reader = new InputStreamReader(file.getInputStream());
                                CSVParser csvParser = new CSVParser(reader,
                                                CSVFormat.DEFAULT.withFirstRecordAsHeader().withTrim())) {

                        for (CSVRecord record : csvParser) {

                                String tentNumber = record.get("tentNumber");

                                // ✅ Skip if already processed in same CSV
                                if (processedTentNumbers.contains(tentNumber)) {
                                        continue;
                                }

                                // ✅ Skip if already exists in DB
                                if (tentRepository.existsByTentNumber(tentNumber)) {
                                        continue;
                                }

                                Tent tent = new Tent();
                                tent.setTentNumber(tentNumber);
                                tent.setTentType(record.get("tentType"));
                                tent.setPricePerNight(Double.valueOf(record.get("pricePerNight")));
                                
                                // Location is optional - use default if not provided
                                String location = record.isMapped("location") && record.get("location") != null 
                                        ? record.get("location") 
                                        : "Main Area";
                                tent.setLocation(location);
                                
                                tent.setMaxOccupancy(Integer.valueOf(record.get("maxOccupancy")));
                                tent.setAmenities(record.get("amenities"));
                                tent.setAvailabilityStatus(record.get("availabilityStatus"));

                                tents.add(tent);
                                processedTentNumbers.add(tentNumber);
                        }

                        List<Tent> savedTents = tentRepository.saveAll(tents);

                        return savedTents.stream()
                                        .map(this::mapToTentResponse)
                                        .toList();

                } catch (Exception e) {
                        throw new RuntimeException("Failed to parse CSV file: " + e.getMessage(), e);
                }
        }

        // ==================================================
        // ENTITY → DTO MAPPER
        // ==================================================
        private TentResponse mapToTentResponse(Tent tent) {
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
                                bookedDates);
        }

    // =============================================
    // CHECK TENT NUMBER AVAILABILITY
    // =============================================
    public boolean isTentNumberAvailable(String tentNumber) {
        return !tentRepository.existsByTentNumber(tentNumber);
    }

}
