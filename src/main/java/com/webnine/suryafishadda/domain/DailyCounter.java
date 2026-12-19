package com.webnine.suryafishadda.domain;

import jakarta.persistence.*;

import java.time.LocalDate;

/** Last token number given out for one business date. Row-locked (SELECT ... FOR UPDATE) while a token is issued. */
@Entity
@Table(name = "daily_counter")
public class DailyCounter {
    @Id private LocalDate businessDate;
    private int lastToken;

    public DailyCounter() {}
    public DailyCounter(LocalDate d) { this.businessDate = d; this.lastToken = 0; }

    public LocalDate getBusinessDate() { return businessDate; }
    public int getLastToken() { return lastToken; }
    public void setLastToken(int lastToken) { this.lastToken = lastToken; }
}
