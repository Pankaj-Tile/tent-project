package com.hotel.management.dto.AdminDTO;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class DashboardOverview {

    // 🏕️ Tent Stats
    private long totalTents;
    private long availableTents;
    private long occupiedTents;

    // 📅 Booking Stats
    private long totalBookings;
    private long totalBookingsToday;
    private long weeklyBookings;
    private long monthlyBookings;

    // 👥 User Stats
    private long totalUsers;
    private long customerCount;
    private long staffCount;
    private long adminCount;
    private long activeUsers;
    private long inactiveUsers;

    // 💰 Revenue Stats
    private double totalRevenue;
    private double todayRevenue;
    private double weeklyRevenue;
    private double monthlyRevenue;

    // 📢 Complaint Stats
    private long openComplaints;
    private long resolvedComplaints;
    private long pendingComplaints;
}
