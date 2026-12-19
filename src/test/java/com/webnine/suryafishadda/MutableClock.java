package com.webnine.suryafishadda;

import java.time.*;

/** A clock the tests can move (e.g. past the address-confirmation deadline). */
public class MutableClock extends Clock {
    private volatile Instant now;
    private final ZoneId zone;

    public MutableClock(Instant start, ZoneId zone) { this.now = start; this.zone = zone; }

    public void set(LocalDateTime indiaTime) { now = indiaTime.atZone(ZoneId.of("Asia/Kolkata")).toInstant(); }
    public void advance(Duration d) { now = now.plus(d); }

    @Override public ZoneId getZone() { return zone; }
    @Override public Clock withZone(ZoneId z) { return new MutableClockView(this, z); }
    @Override public Instant instant() { return now; }

    private static final class MutableClockView extends Clock {
        private final MutableClock base; private final ZoneId zone;
        MutableClockView(MutableClock base, ZoneId zone) { this.base = base; this.zone = zone; }
        @Override public ZoneId getZone() { return zone; }
        @Override public Clock withZone(ZoneId z) { return new MutableClockView(base, z); }
        @Override public Instant instant() { return base.instant(); }
    }
}
