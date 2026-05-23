package com.hotel.management.service;

import com.hotel.management.dto.Complaint.ComplaintRequest;
import com.hotel.management.dto.Complaint.ComplaintResponse;
import com.hotel.management.entity.Booking;
import com.hotel.management.entity.Complaint;
import com.hotel.management.entity.User;
import com.hotel.management.entity.UserRole;
import com.hotel.management.repository.BookingRepository;
import com.hotel.management.repository.ComplaintRepository;
import com.hotel.management.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;

@Service
@Transactional
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public ComplaintService(ComplaintRepository complaintRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
    }

    public List<ComplaintResponse> getAllComplaints() {
        return complaintRepository.findAll(Sort.by(Sort.Direction.DESC, "submissionDate"))
                .stream().map(this::mapToComplaintResponse).toList();
    }

    public Page<ComplaintResponse> getComplaintsByStaff(String staffUsername, Pageable pageable) {
        return complaintRepository.findByAssignedStaffUsername(staffUsername, pageable)
                .map(this::mapToComplaintResponse);
    }

    public Page<ComplaintResponse> getComplaintsByUser(String username, Pageable pageable) {
        return complaintRepository.findByUserUsername(username, pageable)
                .map(this::mapToComplaintResponse);
    }

    // ==================================================
    // CUSTOMER SUBMITS COMPLAINT
    // ==================================================
    public ComplaintResponse submitComplaint(String username, ComplaintRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        Complaint complaint = new Complaint();
        complaint.setUser(user);
        complaint.setBooking(booking);
        complaint.setSubmissionDate(new Date());
        complaint.setCategory(request.getCategory());
        complaint.setTitle(request.getTitle());
        complaint.setDescription(request.getDescription());
        complaint.setStatus("OPEN");

        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    // ==================================================
    // ADMIN ASSIGNS STAFF
    // ==================================================
    public ComplaintResponse assignStaff(Long complaintId, Long staffUserId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        User staff = userRepository.findById(staffUserId)
                .orElseThrow(() -> new RuntimeException("Staff not found"));

        if (staff.getRole() != UserRole.STAFF) {
            throw new RuntimeException("User is not staff");
        }

        complaint.setAssignedStaff(staff);
        complaint.setStatus("IN_PROGRESS");

        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    // ==================================================
    // STAFF RESOLVES COMPLAINT
    // ==================================================
    public ComplaintResponse resolveComplaint(Long complaintId, String resolutionNotes) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        complaint.setStatus("RESOLVED");
        complaint.setResolutionNotes(resolutionNotes);

        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    // ==================================================
    // CUSTOMER CONFIRMS RESOLUTION → CLOSED
    // ==================================================
    public ComplaintResponse confirmResolution(Long complaintId, String username) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException(
                        "The complaint you are looking for does not exist or has been deleted."));

        if (!complaint.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You are not authorized to confirm this complaint.");
        }

        if (!"RESOLVED".equalsIgnoreCase(complaint.getStatus())) {
            throw new RuntimeException("Complaint must be resolved before it can be closed.");
        }

        complaint.setStatus("CLOSED");
        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    // ==================================================
    // CUSTOMER REOPENS COMPLAINT
    // ==================================================
    public ComplaintResponse reopenComplaint(Long complaintId, String username) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException(
                        "The complaint you are looking for does not exist or has been deleted."));

        if (!complaint.getUser().getUsername().equals(username)) {
            throw new RuntimeException("You are not authorized to reopen this complaint.");
        }

        if (!"RESOLVED".equalsIgnoreCase(complaint.getStatus())) {
            throw new RuntimeException("Only resolved complaints can be reopened.");
        }

        complaint.setStatus("IN_PROGRESS");
        complaint.setResolutionNotes(null); // clear old notes
        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    // ==================================================
    // ENTITY → DTO MAPPER
    // ==================================================
    // ==================================================
    // ADMIN SETS PRIORITY LEVEL
    // ==================================================
    public ComplaintResponse setPriorityLevel(Long complaintId, String priorityLevel) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        complaint.setPriorityLevel(priorityLevel);
        Complaint saved = complaintRepository.save(complaint);
        return mapToComplaintResponse(saved);
    }

    private ComplaintResponse mapToComplaintResponse(Complaint complaint) {
        return new ComplaintResponse(
                complaint.getComplaintId(),
                complaint.getUser().getUsername(),
                complaint.getBooking().getBookingId(),
                complaint.getCategory(),
                complaint.getTitle(),
                complaint.getDescription(),
                complaint.getSubmissionDate(),
                complaint.getStatus(),
                complaint.getResolutionNotes(),
                complaint.getAssignedStaff() != null ? complaint.getAssignedStaff().getUsername() : null,
                complaint.getPriorityLevel());
    }
}
