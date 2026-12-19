package com.webnine.suryafishadda.v2.processlog;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** Kong's log lines -> process-log entries (every request is logged; only 5xx and error-log failures are ERROR). */
class KongLogParserTest {
    private static String access(String req, int status) { return "172.17.0.1 - - [09/Dec/2026:08:12:01 +0000] \"" + req + " HTTP/1.1\" " + status + " 56 \"-\" \"Mozilla/5.0\""; }

    @Test void aSuccessfulRequestIsLoggedAsInfo() {
        var p = KongLogParser.parse(access("GET /api/menu?lang=kn", 200)).orElseThrow();
        assertEquals("INFO", p.level()); assertEquals("gateway.request", p.action());
        assertEquals("GET /api/menu -> 200", p.detail());
    }

    @Test void queryStringsNeverReachTheLog() { assertFalse(KongLogParser.parse(access("GET /api/stream?token=SECRET123", 200)).orElseThrow().detail().contains("SECRET")); }

    @Test void rateLimitIsAWarningNotAFailure() {
        var p = KongLogParser.parse(access("POST /api/customer/orders", 429)).orElseThrow();
        assertEquals("WARN", p.level()); assertEquals("gateway.rate-limited", p.action());
    }

    @Test void upstreamTroubleIsAFailure() {
        assertEquals("ERROR", KongLogParser.parse(access("POST /api/customer/orders", 502)).orElseThrow().level());
        assertEquals("ERROR", KongLogParser.parse(access("GET /", 500)).orElseThrow().level());
    }

    @Test void clientMistakesAreOnlyInfoAndTooLargeIsAWarning() {
        assertEquals("INFO", KongLogParser.parse(access("GET /nope", 404)).orElseThrow().level());
        assertEquals("WARN", KongLogParser.parse(access("POST /api/x", 413)).orElseThrow().level());
    }

    @Test void errorLogLines() {
        var p = KongLogParser.parse("2026/12/09 08:12:01 [error] 1234#0: *5 connect() failed (111: Connection refused) while connecting to upstream").orElseThrow();
        assertEquals("ERROR", p.level()); assertEquals("gateway.cannot-reach-app", p.action());
        assertEquals("WARN", KongLogParser.parse("2026/12/09 08:12:01 [warn] 1#0: something").orElseThrow().level());
    }

    @Test void unknownAndBlankLines() {
        assertTrue(KongLogParser.parse("starting kong").isEmpty());
        assertTrue(KongLogParser.parse("  ").isEmpty());
        assertTrue(KongLogParser.parse(null).isEmpty());
    }
}
