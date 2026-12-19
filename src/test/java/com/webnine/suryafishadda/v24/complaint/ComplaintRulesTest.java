package com.webnine.suryafishadda.v24.complaint;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** V2.4 complaint log rules. */
class ComplaintRulesTest {
    static final List<String> LOG = List.of(
        "2026-12-09T20:00:00.000+05:30  INFO 1 --- [x] c.w.BookingService : Token 14 confirmed (ONLINE) total 280",
        "2026-12-10T19:40:00.000+05:30  WARN 1 --- [x] PROCESS [JAVA] db.check slow 900ms",
        "2026-12-10T20:05:11.123+05:30  INFO 1 --- [x] c.w.BookingService : Token 14 confirmed (ONLINE 20:05) total 280",
        "2026-12-10T20:06:00.000+05:30  ERROR 1 --- [x] c.w.SmsService : SMS failed for token 14",
        "java.net.ConnectException: refused",
        "\tat x.y.Z(Z.java:1)",
        "2026-12-10T20:07:00.000+05:30  INFO 1 --- [x] c.w.BookingService : Token 140 confirmed total 99",
        "2026-12-10T20:30:00.000+05:30  INFO 1 --- [x] status token=14 -> READY",
        "2026-12-10T22:30:00.000+05:30  ERROR 1 --- [x] something late at night");

    /** WHY: every line of THAT token on THAT day - not token 140, not yesterday's token 14. */
    @Test void findsTheOrdersOwnLines() {
        ComplaintRules.Result r = ComplaintRules.analyse("main.log", LOG, "2026-12-10", 14, "", 15);
        assertEquals(3, r.order().size(), r.order().toString());
        assertTrue(r.order().stream().noneMatch(l -> l.text().contains("Token 140")));
        assertTrue(r.order().stream().noneMatch(l -> l.text().startsWith("2026-12-09")));
    }
    /** WHY: the problems AROUND the order (15 minutes) are what explain a complaint; a late-night error is not. */
    @Test void problemsAroundTheOrder() {
        ComplaintRules.Result r = ComplaintRules.analyse("main.log", LOG, "2026-12-10", 14, "", 15);
        assertTrue(r.problems().stream().anyMatch(l -> l.text().contains("SMS failed")));
        assertTrue(r.problems().stream().anyMatch(l -> l.text().contains("ConnectException")));     // a stack line belongs to its error
        assertTrue(r.problems().stream().noneMatch(l -> l.text().contains("late at night")));
        assertEquals(Integer.valueOf(2), r.totals().get("ERROR")); assertEquals(Integer.valueOf(1), r.totals().get("WARN"));
    }
    /** WHY: no token and no words = the whole day's problems (a "the app was slow today" complaint). */
    @Test void wholeDay() {
        ComplaintRules.Result r = ComplaintRules.analyse("main.log", LOG, "2026-12-10", null, "", 15);
        assertTrue(r.order().isEmpty()); assertTrue(r.problems().size() >= 3);
    }
    /** WHY: search by words too (a dish, the last digits of a mobile). */
    @Test void words() {
        assertEquals(1, ComplaintRules.analyse("m", LOG, "2026-12-10", null, "sms FAILED", 15).order().size());
    }
    /** ABNORMAL: empty / null files, bad days, same error in two files. */
    @Test void oddInput() {
        assertEquals(0, ComplaintRules.analyse("m", null, "2026-12-10", 14, "", 15).scanned());
        assertEquals("2026-12-10", ComplaintRules.isoDay("10-Dec-2026")); assertNull(ComplaintRules.isoDay("yesterday")); assertNull(ComplaintRules.isoDay(null));
        ComplaintRules.Result a = ComplaintRules.analyse("main.log", LOG, "2026-12-10", 14, "", 15);
        ComplaintRules.Result b = ComplaintRules.analyse("Errors.log", List.of("2026-12-10T20:06:00.000+05:30  ERROR 1 --- [x] c.w.SmsService : SMS failed for token 14"), "2026-12-10", 14, "", 15);
        long sms = ComplaintRules.merge(List.of(a, b), "").problems().stream().filter(l -> l.text().contains("SMS failed")).count();
        assertEquals(1, sms);
        assertTrue(ComplaintRules.rotatedOfDay("suryafishadda.log.2026-12-10.0.gz", "2026-12-10")); assertFalse(ComplaintRules.rotatedOfDay("suryafishadda.log.2026-12-09.0.gz", "2026-12-10"));
    }
}
