package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** A day's running expense (fish purchase, gas, salaries, rent ...) - goes into the profit / loss report. */
@Entity
@Table(name = "expense", indexes = @Index(name = "ix_expense_day", columnList = "businessDate"))
public class Expense {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private LocalDate businessDate;
    @Column(length = 40, nullable = false) private String category;
    @Column(precision = 10, scale = 2, nullable = false) private BigDecimal amount;
    @Column(length = 200) private String note;
    @Column(length = 40) private String createdBy;
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public LocalDate getBusinessDate() { return businessDate; }
    public void setBusinessDate(LocalDate businessDate) { this.businessDate = businessDate; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
