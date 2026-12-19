package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

/** Staff login (Owner/Admin, Counter, Kitchen, Delivery). Password kept only as a BCrypt hash. */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id @Column(length = 40) private String username;
    @Column(length = 100, nullable = false) private String passwordHash;
    @Enumerated(EnumType.STRING) @Column(length = 20, nullable = false) private Role role;
    @Column(length = 80) private String displayName;
    @Column(length = 16) private String phone;
    private boolean active = true;

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
