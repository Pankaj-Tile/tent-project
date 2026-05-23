package com.hotel.management.repository;

import com.hotel.management.entity.Complaint;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    // Find complaints by customer username
    Page<Complaint> findByAssignedStaffUsername(String staffUsername, Pageable pageable);

    Page<Complaint> findByUserUsername(String username, Pageable pageable);

    long countByStatus(String status);

    // Find complaints by booking ID (for deletion)
    List<Complaint> findByBookingBookingId(Long bookingId);

}
