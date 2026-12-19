package com.webnine.suryafishadda.v2.processlog;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Process-log microservice: what is written, at which level, and what never reaches the log. */
class ProcessLogTest {
    private static void fresh() { ProcessLog.reset(); }

    @Test void everyActionIsKeptEvenWhenRoutine() {
        fresh();
        for (int i = 0; i < 50; i++) ProcessLog.info(ProcessLog.CAMEL, "route.done", "route=pendingSweep", 3);
        assertEquals(50, ProcessLog.recent("CAMEL", "INFO", 1000).size());
    }

    @Test void lineFormatIsOneGreppableLine() {
        fresh();
        ProcessLog.info(ProcessLog.R, "report.finish", "ok", 4120);
        assertEquals("PROCESS [R] report.finish 4120ms - ok", ProcessLog.line(ProcessLog.recent("R", "INFO", 1).get(0)));
        ProcessLog.info(ProcessLog.JAVA, "x", "");
        assertEquals("PROCESS [JAVA] x", ProcessLog.line(ProcessLog.recent("JAVA", "INFO", 1).get(0)));
    }

    @Test void newestFirstAndFilteredBySource() {
        fresh();
        ProcessLog.info(ProcessLog.R, "a", "1"); ProcessLog.info(ProcessLog.KONG, "b", "2"); ProcessLog.info(ProcessLog.R, "c", "3");
        var r = ProcessLog.recent("R", "INFO", 10);
        assertEquals(2, r.size());
        assertEquals("c", r.get(0).action());
        assertEquals(3, ProcessLog.recent(null, "INFO", 10).size());
    }

    @Test void errorFilterShowsFailuresOnly() {
        fresh();
        ProcessLog.info(ProcessLog.CAMEL, "route.done", "ok");
        ProcessLog.warn(ProcessLog.CAMEL, "route.slow", "812ms");
        ProcessLog.error(ProcessLog.R, "report.failed", "exit code 1");
        var failures = ProcessLog.recent(null, "ERROR", 10);
        assertEquals(1, failures.size());
        assertEquals("report.failed", failures.get(0).action());
        assertEquals(2, ProcessLog.recent(null, "WARN", 10).size());
    }

    @Test void aBusyHourOfRoutineLinesNeverPushesAProblemOut() {
        fresh();
        ProcessLog.error(ProcessLog.R, "report.failed", "boom");
        for (int i = 0; i < 5000; i++) ProcessLog.info(ProcessLog.CAMEL, "route.done", "route=x", 1);
        assertEquals(1, ProcessLog.recent(null, "ERROR", 10).size());
        assertEquals(1000, ProcessLog.recent(null, "INFO", 5000).size());
    }

    @Test void secretsNeverReachTheLog() {
        fresh();
        ProcessLog.info(ProcessLog.JAVA, "x", "jdbc password=Aiven123 token: abc.def \"apikey\":\"K-99\" ok");
        String d = ProcessLog.recent(null, "INFO", 1).get(0).detail();
        assertFalse(d.contains("Aiven123")); assertFalse(d.contains("abc.def")); assertFalse(d.contains("K-99"));
        assertTrue(d.contains("password=***"));
        assertTrue(d.endsWith("ok"));
    }

    @Test void detailIsOneShortLine() {
        fresh();
        ProcessLog.info(ProcessLog.JAVA, "x", "a\nb\r\nc " + "z".repeat(500));
        String d = ProcessLog.recent(null, "INFO", 1).get(0).detail();
        assertFalse(d.contains("\n")); assertTrue(d.length() <= 303);
    }

    @Test void theSinkReceivesEveryEntryAndABrokenSinkNeverStopsTheApp() {
        fresh();
        List<String> got = new ArrayList<>();
        ProcessLog.setSink(e -> got.add(ProcessLog.line(e)));
        ProcessLog.info(ProcessLog.AI, "order.ask", "lang=kn");
        assertEquals(1, got.size());
        ProcessLog.setSink(e -> { throw new IllegalStateException("disk full"); });
        ProcessLog.info(ProcessLog.AI, "order.ask", "again");
        assertEquals(1, ProcessLog.recent("AI", "INFO", 5).size() - 1);          // both are in the history, the app carried on
    }

    @Test void totalsAreExtraNotInstead() {
        fresh();
        ProcessLog.count("camel.x"); ProcessLog.count("camel.x");
        assertEquals(2L, ProcessLog.counters().get("camel.x").longValue());
        assertEquals(2L, ProcessLog.drainCounters().get("camel.x").longValue());
        assertTrue(ProcessLog.drainCounters().isEmpty());
    }

    @Test void tailOfAFileForTheROutput() throws Exception {
        Path f = Files.createTempFile("rlog", ".txt");
        Files.writeString(f, "line1\nline2\n\nError in plot: boom\n");
        assertEquals("line2 | Error in plot: boom", ProcessLog.tail(f, 3));
        assertEquals("", ProcessLog.tail(Path.of("/no/such/file"), 3));
    }
}
