package com.hotel.management.dto.AdminDTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserResponse {

    private Long id;
    private String name;
    private String email;
    private String mobileNumber;
    private String address;
    private String username;
    private String role;
    private String status;
    private boolean isSuperAdmin;
}
