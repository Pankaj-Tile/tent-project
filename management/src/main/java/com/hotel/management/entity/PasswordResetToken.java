package com.hotel.management.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.Date;

/**
 * Stores password reset tokens for the forgot-password flow.
 */
@Entity
@Getter
@Setter
public class PasswordResetToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String token;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId", nullable = false)
    private User user;

    @Temporal(TemporalType.TIMESTAMP)
    private Date expiryDate;

    private boolean used = false;

    public boolean isExpired() {
        return new Date().after(expiryDate);
    }
}
