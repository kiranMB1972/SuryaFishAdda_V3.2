package com.webnine.suryafishadda.domain;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.Objects;

/** Primary key of a booking: token number + date-time stamp (condition 3). */
public class BookingId implements Serializable {
    private Integer tokenNo;
    private LocalDateTime bookedAt;

    public BookingId() {}
    public BookingId(Integer tokenNo, LocalDateTime bookedAt) { this.tokenNo = tokenNo; this.bookedAt = bookedAt; }

    public Integer getTokenNo() { return tokenNo; }
    public LocalDateTime getBookedAt() { return bookedAt; }

    @Override public boolean equals(Object o) {
        return o instanceof BookingId b && Objects.equals(tokenNo, b.tokenNo) && Objects.equals(bookedAt, b.bookedAt);
    }
    @Override public int hashCode() { return Objects.hash(tokenNo, bookedAt); }
}
