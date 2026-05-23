package com.hotel.management.dto.Complaint;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Date;

@Getter
@AllArgsConstructor
public class ComplaintResponse {

    private Long complaintId;
    private String username; // customer who raised complaint
    private Long bookingId;
    private String category;
    private String title;
    private String description;
    private Date submissionDate;
    private String status; // NEW, IN_PROGRESS, RESOLVED
    private String resolutionNotes; // staff fills this
    private String assignedStaffName; // admin assigns staff
    private String priorityLevel; // LOW, MEDIUM, HIGH, CRITICAL
}
