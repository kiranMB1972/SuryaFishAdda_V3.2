package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * An ONLINE order waiting for the customer to confirm the delivery address (condition 5).
 * It has NO token yet - tokens go only to confirmed bookings, so the day's token numbers stay 1, 2, 3 ... with no gaps.
 * Not confirmed before the deadline -> CANCELLED_NO_RESPONSE (Camel sweep every 5 s).
 */
@Entity
@Table(name = "pending_order", indexes = @Index(name = "ix_pending_state", columnList = "state, deadline"))
public class PendingOrder {
    @Id @Column(length = 36) private String id;
    @Column(length = 16, nullable = false) private String phone;
    @Column(length = 5) private String lang;
    @Lob @Column(nullable = false) private String itemsJson;     // [{"code":"FISH_FRY","qty":2}]
    private Double lat;
    private Double lng;
    private Double accuracyMetres;
    private Double distanceMetres;
    @Column(length = 500) private String addressText;
    @Column(length = 200) private String landmark;
    @Column(length = 80) private String customerName;
    private LocalDateTime createdAt;
    private LocalDateTime deadline;
    @Enumerated(EnumType.STRING) @Column(length = 30, nullable = false) private PendingState state;
    private Integer tokenNo;
    private LocalDate businessDate;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getLang() { return lang; }
    public void setLang(String lang) { this.lang = lang; }
    public String getItemsJson() { return itemsJson; }
    public void setItemsJson(String itemsJson) { this.itemsJson = itemsJson; }
    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }
    public Double getLng() { return lng; }
    public void setLng(Double lng) { this.lng = lng; }
    public Double getAccuracyMetres() { return accuracyMetres; }
    public void setAccuracyMetres(Double accuracyMetres) { this.accuracyMetres = accuracyMetres; }
    public Double getDistanceMetres() { return distanceMetres; }
    public void setDistanceMetres(Double distanceMetres) { this.distanceMetres = distanceMetres; }
    public String getAddressText() { return addressText; }
    public void setAddressText(String addressText) { this.addressText = addressText; }
    public String getLandmark() { return landmark; }
    public void setLandmark(String landmark) { this.landmark = landmark; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }
    public PendingState getState() { return state; }
    public void setState(PendingState state) { this.state = state; }
    public Integer getTokenNo() { return tokenNo; }
    public void setTokenNo(Integer tokenNo) { this.tokenNo = tokenNo; }
    public LocalDate getBusinessDate() { return businessDate; }
    public void setBusinessDate(LocalDate businessDate) { this.businessDate = businessDate; }
}
