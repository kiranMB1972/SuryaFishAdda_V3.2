package com.webnine.suryafishadda.v23.warmup;

import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** V2.3 warm-up rules. The warm-up is decoration for speed: whatever is odd, it must stay harmless. */
class WarmupRulesTest {
    /** WHY: the warm-up must never touch a login, an order or an admin page - only public read-only pages. */
    @Test void onlyPublicReadOnlyPaths() {
        for (String p : WarmupRules.paths()) { assertTrue(p.startsWith("/"), p); assertFalse(p.contains("admin") || p.contains("auth") || p.contains("customer") || p.contains("bookings"), p); }
    }
    /** SECURITY: a base that is not this machine, or a path that climbs out, is refused. */
    @Test void onlyLocalAndSafe() {
        assertTrue(WarmupRules.isSafe("http://localhost:8093", "/api/menu"));
        assertFalse(WarmupRules.isSafe("http://evil.example", "/api/menu"));
        assertFalse(WarmupRules.isSafe("http://localhost:8093", "/../etc"));
        assertFalse(WarmupRules.isSafe("http://localhost:8093", "api/menu"));
        assertFalse(WarmupRules.isSafe(null, null));
    }
    /** ABNORMAL: nothing answered, nulls, or a failed call (-1) must still give a readable line, not an exception. */
    @Test void summaryHandlesOddInput() {
        assertEquals("0 page(s) warmed, 0 failed, slowest 0 ms", WarmupRules.summary(null, 0));
        assertEquals("2 page(s) warmed, 1 failed, slowest 80 ms", WarmupRules.summary(Arrays.asList(30L, -1L, null, 80L), 1));
        assertEquals("0 page(s) warmed, 6 failed, slowest 0 ms", WarmupRules.summary(List.of(), 6));
    }
}
