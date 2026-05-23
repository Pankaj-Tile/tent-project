package com.hotel.management.service;

import com.hotel.management.dto.RegisterRequest;
import com.hotel.management.dto.AdminDTO.AdminUserResponse;
import com.hotel.management.dto.AdminDTO.DashboardOverview;
import com.hotel.management.dto.Booking.BookingRequest;
import com.hotel.management.dto.Booking.BookingResponse;
import com.hotel.management.entity.User;
import com.hotel.management.entity.UserRole;
import com.hotel.management.repository.BookingRepository;
import com.hotel.management.repository.ComplaintRepository;
import com.hotel.management.repository.InvoiceRepository;
import com.hotel.management.repository.TentRepository;
import com.hotel.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.Date;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final BookingService bookingService;
    private final BookingRepository bookingRepository;
    private final TentRepository roomRepository;
    private final ComplaintRepository complaintRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceService invoiceService;
    @Value("${app.super-admin.username}")
    private String superAdminUsername;

    @Value("${app.super-admin.email}")
    private String superAdminEmail;

    // ---------------- GET ALL USERS ----------------
    public Page<AdminUserResponse> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(this::mapToUserResponse);
    }

    // ---------------- CHECK IF USER IS SUPER ADMIN ----------------
    private boolean isSuperAdmin(User user) {
        return user.getUsername().equals(superAdminUsername) || 
               user.getEmail().equals(superAdminEmail);
    }

    private void validateNotSuperAdmin(User user) {
        if (isSuperAdmin(user)) {
            throw new RuntimeException("Cannot modify or delete the super admin account");
        }
    }

  @Transactional
    public AdminUserResponse updateUserStatus(Long userId, String status) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // ⚠️ Prevent modifying super admin
        validateNotSuperAdmin(user);

        // ✅ normalize
        String normalized = status.toUpperCase();

        if (!normalized.equals("ACTIVE") && !normalized.equals("INACTIVE")) {
            throw new RuntimeException("Status must be ACTIVE or INACTIVE");
        }

        user.setStatus(normalized);

        // 🔒 sync with lock flag (VERY IMPORTANT)
        if ("INACTIVE".equals(normalized)) {
            user.setAccountLocked(true);
        } else {
            user.setStatus("ACTIVE");
            user.setAccountLocked(false);
            user.setFailedAttempts(0);
        }

        userRepository.save(user);

        return mapToUserResponse(user);
    }

    // ---------------- ADD USER ----------------
    public AdminUserResponse addUser(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already exists");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        if (userRepository.existsByMobileNumber(request.getMobileNumber())) {
            throw new RuntimeException("Mobile number already exists");
        }

        User user = new User();
        user.setName(request.getName());
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setMobileNumber(request.getMobileNumber());
        user.setAddress(request.getAddress());
        user.setStatus("ACTIVE");
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        UserRole role = UserRole.valueOf(request.getRole().toUpperCase());
        user.setRole(role);

        return mapToUserResponse(userRepository.save(user));
    }

    // ---------------- UPDATE USER ----------------
    public AdminUserResponse updateUser(Long userId, RegisterRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // ⚠️ Prevent modifying super admin
        validateNotSuperAdmin(user);

        if (request.getName() != null && !request.getName().isBlank())
            user.setName(request.getName());
        if (request.getUsername() != null && !request.getUsername().isBlank())
            user.setUsername(request.getUsername());
        if (request.getEmail() != null && !request.getEmail().isBlank())
            user.setEmail(request.getEmail());
        if (request.getMobileNumber() != null && !request.getMobileNumber().isBlank())
            user.setMobileNumber(request.getMobileNumber());
        if (request.getAddress() != null && !request.getAddress().isBlank())
            user.setAddress(request.getAddress());
        if (request.getRole() != null && !request.getRole().isBlank())
            user.setRole(UserRole.valueOf(request.getRole().toUpperCase()));
        if (request.getPassword() != null && !request.getPassword().isBlank())
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setStatus("ACTIVE");

        return mapToUserResponse(userRepository.save(user));
    }

    // ---------------- DELETE USER ----------------
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // ⚠️ Prevent deleting super admin
        validateNotSuperAdmin(user);
        
        userRepository.delete(user);
    }

    // ---------------- MAPPER ----------------
    private AdminUserResponse mapToUserResponse(User user) {
        return new AdminUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getMobileNumber(),
                user.getAddress(),
                user.getUsername(),
                user.getRole().name(),
                user.getStatus(),
                isSuperAdmin(user)
        );
    }

    @Transactional
    public BookingResponse addBookingByAdmin(String username, Long tentId, BookingRequest request) {
         BookingResponse booking = bookingService.addBookingForUser(username, tentId, request);
        invoiceService.generateInvoice(username, booking.getBookingId());
        return booking;
    }

    // ================================================================
    // DASHBOARD — Comprehensive Analytics
    // ================================================================
    public DashboardOverview getDashboardOverview() {
        Date today = new Date();

        // --- Date ranges ---
        LocalDate nowLocal = LocalDate.now(ZoneId.systemDefault());

        Date startOfToday = toDate(nowLocal);
        Date endOfToday = toDate(nowLocal.plusDays(1));

        Date startOfWeek = toDate(nowLocal.minusDays(6));
        Date startOfMonth = toDate(nowLocal.with(TemporalAdjusters.firstDayOfMonth()));

        // --- Tent Stats ---
        long totalTents = roomRepository.count();
        long availableTents = roomRepository.countByAvailabilityStatus("AVAILABLE");
        // Calculate occupied tents based on actual bookings for today
        long occupiedTents = bookingRepository.countOccupiedTentsForToday(today);

        // --- Booking Stats ---
        long totalBookings = bookingRepository.count();
        long totalBookingsToday = bookingRepository.countBookingsForDate(startOfToday, endOfToday);
        long weeklyBookings = bookingRepository.countBookingsInRange(startOfWeek, endOfToday);
        long monthlyBookings = bookingRepository.countBookingsInRange(startOfMonth, endOfToday);

        // --- User Stats ---
        long totalUsers = userRepository.count();
        long customerCount = userRepository.countByRole(UserRole.USER);
        long staffCount = userRepository.countByRole(UserRole.STAFF);
        long adminCount = userRepository.countByRole(UserRole.ADMIN);
        long activeUsers = userRepository.countByStatus("ACTIVE");
        long inactiveUsers = userRepository.countByStatus("INACTIVE");

        // --- Revenue Stats (Based on Invoices) ---
        // This accounts for refunds properly:
        // - Full refund: ₹0 revenue
        // - Partial refund: Only cancellation charge counts as revenue
        // - No refund: Full amount counts as revenue
        // - Active bookings: Full amount counts as revenue
        double totalRevenue = invoiceRepository.sumTotalRevenue();
        double todayRevenue = invoiceRepository.sumRevenueInRange(startOfToday, endOfToday);
        double weeklyRevenue = invoiceRepository.sumRevenueInRange(startOfWeek, endOfToday);
        double monthlyRevenue = invoiceRepository.sumRevenueInRange(startOfMonth, endOfToday);

        // --- Complaint Stats ---
        long openComplaints = complaintRepository.countByStatus("OPEN");
        long resolvedComplaints = complaintRepository.countByStatus("RESOLVED");
        long pendingComplaints = complaintRepository.countByStatus("PENDING");

        return DashboardOverview.builder()
                .totalTents(totalTents)
                .availableTents(availableTents)
                .occupiedTents(occupiedTents)
                .totalBookings(totalBookings)
                .totalBookingsToday(totalBookingsToday)
                .weeklyBookings(weeklyBookings)
                .monthlyBookings(monthlyBookings)
                .totalUsers(totalUsers)
                .customerCount(customerCount)
                .staffCount(staffCount)
                .adminCount(adminCount)
                .activeUsers(activeUsers)
                .inactiveUsers(inactiveUsers)
                .totalRevenue(totalRevenue)
                .todayRevenue(todayRevenue)
                .weeklyRevenue(weeklyRevenue)
                .monthlyRevenue(monthlyRevenue)
                .openComplaints(openComplaints)
                .resolvedComplaints(resolvedComplaints)
                .pendingComplaints(pendingComplaints)
                .build();
    }

    private Date toDate(LocalDate localDate) {
        return Date.from(localDate.atStartOfDay(ZoneId.systemDefault()).toInstant());
    }

    // ==================== ADMIN PROFILE ====================
    
    public AdminUserResponse getUserProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return mapToUserResponse(user);
    }

    public AdminUserResponse updateUserProfile(String username, RegisterRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (request.getName() != null && !request.getName().isBlank())
            user.setName(request.getName());
        if (request.getEmail() != null && !request.getEmail().isBlank())
            user.setEmail(request.getEmail());
        if (request.getMobileNumber() != null && !request.getMobileNumber().isBlank())
            user.setMobileNumber(request.getMobileNumber());
        if (request.getAddress() != null && !request.getAddress().isBlank())
            user.setAddress(request.getAddress());

        return mapToUserResponse(userRepository.save(user));
    }
}
