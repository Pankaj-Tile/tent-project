package com.hotel.management.controller;

import com.hotel.management.dto.Complaint.ComplaintResponse;
import com.hotel.management.service.ComplaintService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/staff/complaints")
@RequiredArgsConstructor
@PreAuthorize("hasRole('STAFF')")
public class StaffController {

    private final ComplaintService complaintService;

    // STAFF: View complaints assigned to them (paginated)
    @GetMapping("/{staffUsername}/assigned")
    public Page<ComplaintResponse> viewAssignedComplaints(
            @PathVariable String staffUsername,
            Pageable pageable) {
        return complaintService.getComplaintsByStaff(staffUsername, pageable);
    }

    // STAFF: Resolve complaint
    @PutMapping("/{complaintId}/resolve")
    public ComplaintResponse resolveComplaint(
            @PathVariable Long complaintId,
            @RequestBody String resolutionNotes) {
        return complaintService.resolveComplaint(complaintId, resolutionNotes);
    }
}
