package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A CONFIRMED booking.
 * Primary key = (token_no, booked_at)  - condition 3 (booked_at kept to the millisecond, shown as DD-Mon-YYYY HH:MM:SS:MS).
 * Extra guard  = UNIQUE (business_date, token_no) - the database itself refuses a second token N on the same day,
 * because the time stamp alone would let two "token 5" rows in (different milliseconds).
 * Customer mobile number = optional reference (condition 3).
 */
@Entity
@IdClass(BookingId.class)
@Table(name = "booking",
       uniqueConstraints = @UniqueConstraint(name = "uk_booking_day_token", columnNames = {"business_date", "token_no"}),
       indexes = {@Index(name = "ix_booking_day", columnList = "business_date"), @Index(name = "ix_booking_phone", columnList = "phone"),
                  @Index(name = "ix_booking_key", columnList = "customer_key", unique = true)})
public class Booking {
    @Id @Column(name = "token_no", nullable = false) private Integer tokenNo;
    @Id @Column(name = "booked_at", nullable = false) private LocalDateTime bookedAt;

    @Column(name = "business_date", nullable = false) private LocalDate businessDate;
    @Enumerated(EnumType.STRING) @Column(length = 20, nullable = false) private OrderMode mode;
    @Enumerated(EnumType.STRING) @Column(length = 20, nullable = false) private BookingStatus status;
    @Enumerated(EnumType.STRING) @Column(length = 20) private PaymentMethod paymentMethod;
    private boolean paid;
    private boolean paymentClaimed;                           // customer tapped "I have paid" (UPI) - admin verifies
    @Column(length = 40) private String upiRef;               // UPI reference / UTR the customer typed (optional)
    @Column(length = 40) private String upiPayee;             // which partner was paid (Surya / Pradeep)
    @Column(name = "customer_key", length = 36) private String customerKey;
    @Column(length = 40) private String razorpayOrderId;      // Razorpay order made for this booking
    @Column(length = 40) private String razorpayPaymentId;    // Razorpay payment that paid it (signature verified)   // lets the customer's phone follow this order - no login

    @Column(length = 16) private String phone;              // optional reference
    @Column(length = 80) private String customerName;
    @Column(length = 5) private String lang;
    @Column(length = 500) private String addressText;
    @Column(length = 200) private String landmark;
    private Double lat;
    private Double lng;
    private Double distanceMetres;
    @Column(length = 200) private String mapsLink;

    @Column(precision = 10, scale = 2) private BigDecimal itemsTotal;
    @Column(precision = 10, scale = 2) private BigDecimal deliveryCharge;
    @Column(precision = 10, scale = 2) private BigDecimal grandTotal;
    @Column(length = 40) private String createdBy;
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("id ASC")
    private List<BookingItem> items = new ArrayList<>();

    public void addItem(BookingItem i) { i.setBooking(this); items.add(i); }

    public Integer getTokenNo() { return tokenNo; }
    public void setTokenNo(Integer tokenNo) { this.tokenNo = tokenNo; }
    public LocalDateTime getBookedAt() { return bookedAt; }
    public void setBookedAt(LocalDateTime bookedAt) { this.bookedAt = bookedAt; }
    public LocalDate getBusinessDate() { return businessDate; }
    public void setBusinessDate(LocalDate businessDate) { this.businessDate = businessDate; }
    public OrderMode getMode() { return mode; }
    public void setMode(OrderMode mode) { this.mode = mode; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public boolean isPaid() { return paid; }
    public void setPaid(boolean paid) { this.paid = paid; }
    public boolean isPaymentClaimed() { return paymentClaimed; }
    public void setPaymentClaimed(boolean paymentClaimed) { this.paymentClaimed = paymentClaimed; }
    public String getUpiRef() { return upiRef; }
    public void setUpiRef(String upiRef) { this.upiRef = upiRef; }
    public String getUpiPayee() { return upiPayee; }
    public void setUpiPayee(String upiPayee) { this.upiPayee = upiPayee; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String razorpayOrderId) { this.razorpayOrderId = razorpayOrderId; }
    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public void setRazorpayPaymentId(String razorpayPaymentId) { this.razorpayPaymentId = razorpayPaymentId; }
    public String getCustomerKey() { return customerKey; }
    public void setCustomerKey(String customerKey) { this.customerKey = customerKey; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getLang() { return lang; }
    public void setLang(String lang) { this.lang = lang; }
    public String getAddressText() { return addressText; }
    public void setAddressText(String addressText) { this.addressText = addressText; }
    public String getLandmark() { return landmark; }
    public void setLandmark(String landmark) { this.landmark = landmark; }
    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }
    public Double getLng() { return lng; }
    public void setLng(Double lng) { this.lng = lng; }
    public Double getDistanceMetres() { return distanceMetres; }
    public void setDistanceMetres(Double distanceMetres) { this.distanceMetres = distanceMetres; }
    public String getMapsLink() { return mapsLink; }
    public void setMapsLink(String mapsLink) { this.mapsLink = mapsLink; }
    public BigDecimal getItemsTotal() { return itemsTotal; }
    public void setItemsTotal(BigDecimal itemsTotal) { this.itemsTotal = itemsTotal; }
    public BigDecimal getDeliveryCharge() { return deliveryCharge; }
    public void setDeliveryCharge(BigDecimal deliveryCharge) { this.deliveryCharge = deliveryCharge; }
    public BigDecimal getGrandTotal() { return grandTotal; }
    public void setGrandTotal(BigDecimal grandTotal) { this.grandTotal = grandTotal; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public List<BookingItem> getItems() { return items; }
}
