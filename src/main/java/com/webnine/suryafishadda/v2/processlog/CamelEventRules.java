package com.webnine.suryafishadda.v2.processlog;

/** Plain-Java rules of the Camel logger. Every finished route run is logged; a slow one is logged as a WARNING. */
public final class CamelEventRules {
    public static final long SLOW_MS = 500;

    private CamelEventRules() {}

    public static String levelFor(long ms) { return ms >= SLOW_MS ? ProcessLog.WARN : ProcessLog.INFO; }

    public static String actionFor(long ms) { return ms >= SLOW_MS ? "route.slow" : "route.done"; }

    public static String routeOf(String routeId) { return routeId == null || routeId.isBlank() ? "unknown" : routeId; }
}
