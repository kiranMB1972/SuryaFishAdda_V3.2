package com.webnine.suryafishadda.service;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Plain-Java rules shared by every service (no Spring, unit-tested):
 *  - working hours 06:00 (open) to 22:00 (closed), India time (condition 2);
 *  - the "business date" a booking belongs to (token numbers restart at 1 every date - condition 3);
 *  - the DD-Mon-YYYY HH:MM:SS:MS stamp format (condition 3);
 *  - great-circle distance for "is the customer at the hotel or away" (condition 5).
 */
public final class BusinessRules {

    public static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    /** 07-Dec-2026 13:10:05:123 */
    public static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm:ss:SSS", Locale.ENGLISH);
    public static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd-MMM-yyyy", Locale.ENGLISH);

    private final LocalTime open;
    private final LocalTime close;

    public BusinessRules(LocalTime open, LocalTime close) {
        if (!open.isBefore(close)) throw new IllegalArgumentException("open must be before close");
        this.open = open;
        this.close = close;
    }

    public LocalTime open() { return open; }
    public LocalTime close() { return close; }

    /** Open from 06:00:00.000 up to (not including) 22:00:00.000. */
    public boolean isOpen(LocalDateTime indiaNow) {
        LocalTime t = indiaNow.toLocalTime();
        return !t.isBefore(open) && t.isBefore(close);
    }

    /** When the hotel opens next (today if before opening, else tomorrow). */
    public LocalDateTime nextOpening(LocalDateTime indiaNow) {
        LocalDateTime today = indiaNow.toLocalDate().atTime(open);
        return indiaNow.isBefore(today) ? today : today.plusDays(1);
    }

    /** Booking stamp: India time, cut to milliseconds (the DB keeps exactly what the screen shows). */
    public static LocalDateTime stamp(Clock clock) {
        return LocalDateTime.now(clock.withZone(INDIA)).truncatedTo(java.time.temporal.ChronoUnit.MILLIS);
    }

    public static LocalDateTime nowIndia(Clock clock) { return LocalDateTime.now(clock.withZone(INDIA)); }

    public static String format(LocalDateTime t) { return t == null ? "" : STAMP.format(t); }

    /** Haversine distance in metres. */
    public static double distanceMetres(double lat1, double lon1, double lat2, double lon2) {
        double r = 6_371_000d;
        double dLat = Math.toRadians(lat2 - lat1), dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    /** Google Maps link for a point (opens the map app on phones; no API key needed). */
    public static String mapsLink(double lat, double lng) {
        return String.format(Locale.ROOT, "https://www.google.com/maps/search/?api=1&query=%.6f,%.6f", lat, lng);
    }

    /** Indian mobile number: 10 digits starting 6-9, optional +91 / 91 / 0 in front. Returns +91XXXXXXXXXX or null. */
    public static String normaliseIndianMobile(String raw) {
        if (raw == null) return null;
        String d = raw.replaceAll("[^0-9]", "");
        if (d.length() == 12 && d.startsWith("91")) d = d.substring(2);
        else if (d.length() == 11 && d.startsWith("0")) d = d.substring(1);
        if (d.length() != 10 || d.charAt(0) < '6') return null;
        return "+91" + d;
    }
}
