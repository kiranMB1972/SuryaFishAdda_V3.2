package com.webnine.suryafishadda.v42.doorstep;

import com.webnine.suryafishadda.service.BusinessRules;

/**
 * V4.2.2 - pure rules of the door-step confirmation (no Spring, no database).
 * After a payment the customer's OWN phone is asked, with a link, to confirm the exact door. States are plain strings:
 * REQUESTED (asked), CONFIRMED (the pin is where the order said), CORRECTED (the customer moved it a long way - the hotel is told).
 * A website cannot find a person from a phone number or Wi-Fi name; only the customer's device, with their permission, can.
 */
public final class DoorstepRules {
    private DoorstepRules() {}

    public static final String REQUESTED = "REQUESTED", CONFIRMED = "CONFIRMED", CORRECTED = "CORRECTED";
    public static final double CORRECTED_FROM_METRES = 150;

    /** A stored fix: state|lat|lng|accuracy|epochMillis|movedMetres */
    public record Fix(String state, double lat, double lng, int acc, long ts, int moved) {}

    /** Trimmed text of at most max characters, null when blank. */
    public static String clip(String s, int max) { if (s == null) return null; String t = s.strip(); return t.isEmpty() ? null : t.length() > max ? t.substring(0, max) : t; }

    public static String key(String customerKey) { return "doorstep." + customerKey; }

    public static String encode(Fix f) {
        return String.join("|", f.state(), String.format(java.util.Locale.ROOT, "%.6f", f.lat()), String.format(java.util.Locale.ROOT, "%.6f", f.lng()),
                String.valueOf(f.acc()), String.valueOf(f.ts()), String.valueOf(f.moved()));
    }

    /** null for anything that is not a stored fix (never throws). */
    public static Fix decode(String s) {
        try {
            if (s == null || s.isBlank()) return null;
            String[] p = s.split("\\|", -1);
            if (p.length != 6) return null;
            return new Fix(p[0], Double.parseDouble(p[1]), Double.parseDouble(p[2]), Integer.parseInt(p[3]), Long.parseLong(p[4]), Integer.parseInt(p[5]));
        } catch (RuntimeException e) { return null; }
    }

    /** CORRECTED when the customer moved the pin 150 m or more from where the order had it; no earlier point = CONFIRMED. */
    public static String stateFor(Double oldLat, Double oldLng, double newLat, double newLng) {
        return movedMetres(oldLat, oldLng, newLat, newLng) >= CORRECTED_FROM_METRES ? CORRECTED : CONFIRMED;
    }

    public static int movedMetres(Double oldLat, Double oldLng, double newLat, double newLng) {
        if (oldLat == null || oldLng == null) return 0;
        return (int) Math.round(BusinessRules.distanceMetres(oldLat, oldLng, newLat, newLng));
    }

    public static String requestSms(String hotel, int token, String base, String key) {
        return (hotel + ": token " + token + " is paid. Please confirm your door-step location so the delivery reaches you exactly: " + base + "/#/where/" + key).strip();
    }

    public static String flash(String state, int token, int moved) {
        return CORRECTED.equals(state) ? "Token " + token + ": customer moved the door pin " + moved + " m - use the new pin" : "Token " + token + ": door-step confirmed by the customer";
    }
}
