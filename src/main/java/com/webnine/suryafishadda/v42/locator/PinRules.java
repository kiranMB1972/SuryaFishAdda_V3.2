package com.webnine.suryafishadda.v42.locator;

/** V4.2: rules for a pin the customer dragged on the confirm map. Pure - no Spring, no database. */
public final class PinRules {
    private PinRules() {}

    /** null when the point is usable, otherwise the sentence to show the customer. */
    public static String check(Double lat, Double lng) {
        if (lat == null || lng == null || lat.isNaN() || lng.isNaN()) return "Move the pin to your delivery place";
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return "Location is not valid";
        if (lat < 6.0 || lat > 37.6 || lng < 68.0 || lng > 97.5) return "This pin is outside India - move it to your delivery place";
        return null;
    }
}
