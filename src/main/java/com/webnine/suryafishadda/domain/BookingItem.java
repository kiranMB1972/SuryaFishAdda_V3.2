package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;

/** One line of a booking. Price and cost are copied at booking time (later menu price changes do not alter old bills). */
@Entity
@Table(name = "booking_item")
public class BookingItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumns({
        @JoinColumn(name = "token_no", referencedColumnName = "token_no", nullable = false),
        @JoinColumn(name = "booked_at", referencedColumnName = "booked_at", nullable = false)
    })
    private Booking booking;

    @Column(length = 40, nullable = false) private String menuCode;
    @Column(length = 120) private String nameEn;
    private int qty;
    @Column(precision = 10, scale = 2) private BigDecimal unitPrice;
    @Column(precision = 10, scale = 2) private BigDecimal unitCost;
    @Column(precision = 10, scale = 2) private BigDecimal lineTotal;

    public Long getId() { return id; }
    public Booking getBooking() { return booking; }
    public void setBooking(Booking booking) { this.booking = booking; }
    public String getMenuCode() { return menuCode; }
    public void setMenuCode(String menuCode) { this.menuCode = menuCode; }
    public String getNameEn() { return nameEn; }
    public void setNameEn(String nameEn) { this.nameEn = nameEn; }
    public int getQty() { return qty; }
    public void setQty(int qty) { this.qty = qty; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getUnitCost() { return unitCost; }
    public void setUnitCost(BigDecimal unitCost) { this.unitCost = unitCost; }
    public BigDecimal getLineTotal() { return lineTotal; }
    public void setLineTotal(BigDecimal lineTotal) { this.lineTotal = lineTotal; }
}
