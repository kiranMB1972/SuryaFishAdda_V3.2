package com.webnine.suryafishadda.v2.launcher;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Launcher microservice: only this PC may open Edge, and only the app's own pages are opened. */
class EdgeOpenRulesTest {
    @Test void onlyThisPcMayAsk() {
        assertTrue(EdgeOpenRules.isThisPc("127.0.0.1"));
        assertTrue(EdgeOpenRules.isThisPc("0:0:0:0:0:0:0:1"));
        assertFalse(EdgeOpenRules.isThisPc("192.168.1.20"));
        assertFalse(EdgeOpenRules.isThisPc(null));
    }

    @Test void routesAreCleanedAndNothingElseGetsThrough() {
        assertEquals("#/admin", EdgeOpenRules.safeRoute("#/admin"));
        assertEquals("#/admin", EdgeOpenRules.safeRoute("/admin"));
        assertEquals("", EdgeOpenRules.safeRoute(null));
        assertEquals("", EdgeOpenRules.safeRoute("#/"));
        assertEquals("", EdgeOpenRules.safeRoute("#/admin&calc.exe"));
        assertEquals("", EdgeOpenRules.safeRoute("javascript:alert(1)"));
        assertEquals("", EdgeOpenRules.safeRoute("http://evil.example/"));
    }

    @Test void theAddressIsAlwaysLocalhost() {
        assertEquals("http://localhost:8093/", EdgeOpenRules.url(8093, null));
        assertEquals("http://localhost:8093/#/admin", EdgeOpenRules.url(8093, "#/admin"));
    }
}
