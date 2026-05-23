package com.hotel.management.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.Date;

@Entity
@Getter
@Setter
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long complaintId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId")
    private User user; // customer who raised complaint

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bookingId")
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignedStaffId")
    private User assignedStaff; // staff assigned by admin

    private Date submissionDate;
    private String category;
    private String title;
    private String description;
    private String status; // e.g. NEW, IN_PROGRESS, RESOLVED
    private String resolutionNotes; // staff fills this

    private String priorityLevel; // LOW, MEDIUM, HIGH, CRITICAL - set by admin
}
