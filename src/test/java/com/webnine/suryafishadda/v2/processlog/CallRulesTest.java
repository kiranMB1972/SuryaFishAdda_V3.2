package com.webnine.suryafishadda.v2.processlog;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** V2.0 call logger and Camel rules: ERROR only for failures. */
class CallRulesTest {
    @Test void serviceNameFromThePath() {
        assertEquals("narration", V2CallRules.serviceOf("/api/v2/narration/menu"));
        assertEquals("aquarium", V2CallRules.serviceOf("/api/v2/aquarium"));
        assertEquals("keyboard", V2CallRules.serviceOf("/api/v2/keyboard/kn"));
        assertEquals("unknown", V2CallRules.serviceOf("/api/menu"));
        assertEquals("unknown", V2CallRules.serviceOf(null));
    }

    @Test void levelsErrorMeansFailureOnly() {
        assertEquals("INFO", V2CallRules.levelFor(200, false, 12));
        assertEquals("INFO", V2CallRules.levelFor(304, false, 12));
        assertEquals("WARN", V2CallRules.levelFor(404, false, 12));       // a wrong address is not a failure of the service
        assertEquals("WARN", V2CallRules.levelFor(200, false, 900));      // slow is a warning
        assertEquals("ERROR", V2CallRules.levelFor(500, false, 12));
        assertEquals("ERROR", V2CallRules.levelFor(200, true, 12));       // an exception escaped
    }

    @Test void camelRunsAreInfoUnlessSlow() {
        assertEquals("INFO", CamelEventRules.levelFor(3));
        assertEquals("route.done", CamelEventRules.actionFor(3));
        assertEquals("WARN", CamelEventRules.levelFor(500));
        assertEquals("route.slow", CamelEventRules.actionFor(900));
        assertEquals("unknown", CamelEventRules.routeOf(null));
        assertEquals("housekeeping", CamelEventRules.routeOf("housekeeping"));
    }
}
