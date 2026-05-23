package com.hotel.management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.hotel.management.entity.User;
import com.hotel.management.entity.UserRole;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByMobileNumber(String mobileNumber);

    // Case-sensitive username lookup using BINARY comparison for MySQL
    @Query(value = "SELECT * FROM users WHERE BINARY username = :username", nativeQuery = true)
    Optional<User> findByUsername(@Param("username") String username);
    
    Optional<User> findByUsernameIgnoreCase(String username);

    Optional<User> findByEmail(String email);

    long countByStatus(String status);
    
    long countByRole(UserRole role);
}
