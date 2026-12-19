package com.webnine.suryafishadda.v4.retest;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** One Rs 1 UPI test per booking (table booking_retest, keyed by the booking's customer key). Own table - the booking table is not touched. */
@Entity
@Table(name = "booking_retest", indexes = @Index(name = "ix_retest_day_token", columnList = "business_date,token_no"))
public class Retest {
    @Id @Column(name = "customer_key", length = 36) private String customerKey;
    @Column(name = "business_date", nullable = false) private LocalDate businessDate;
    @Column(name = "token_no", nullable = false) private Integer tokenNo;
    @Column(length = 12, nullable = false) private String state = RetestRules.NONE;
    @Column(length = 40) private String upiRef;
    private LocalDateTime claimedAt;
    private LocalDateTime confirmedAt;

    protected Retest() { }
    public Retest(String customerKey, LocalDate businessDate, Integer tokenNo) { this.customerKey = customerKey; this.businessDate = businessDate; this.tokenNo = tokenNo; }

    public String getCustomerKey() { return customerKey; }
    public LocalDate getBusinessDate() { return businessDate; }
    public Integer getTokenNo() { return tokenNo; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getUpiRef() { return upiRef; }
    public void setUpiRef(String upiRef) { this.upiRef = upiRef; }
    public LocalDateTime getClaimedAt() { return claimedAt; }
    public void setClaimedAt(LocalDateTime t) { this.claimedAt = t; }
    public LocalDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(LocalDateTime t) { this.confirmedAt = t; }
}
