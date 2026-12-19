package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

/**
 * V2.2 - errors, exceptions, abnormal input and SHOW-STOPPING situations of the logging. Every test says WHY it exists.
 * The one rule behind all of them: logging is a helper; whatever goes wrong with it, ordering fish must keep working.
 */
class RunLogAbnormalTest {
    @TempDir Path tmp;

    @BeforeEach void setUp() { ProcessLog.reset(); }
    @AfterEach void tearDown() { ProcessLog.reset(); }

    /** SHOW-STOPPER: the owner's PC has a FILE called "Run Anomolies" (or a read-only folder). init() and append() must stay silent, never throw. */
    @Test void aFileInPlaceOfTheFolderNeverStopsTheApplication() throws IOException {
        Path blocked = tmp.resolve("Run Anomolies"); Files.writeString(blocked, "I am a file, not a folder");
        AnomalyFolder f = new AnomalyFolder(blocked);
        assertDoesNotThrow(f::init);
        ProcessLog.setSink(f::append);
        assertDoesNotThrow(() -> ProcessLog.error(ProcessLog.JAVA, "x", "boom"));
        assertDoesNotThrow(() -> f.appendTrace("T", "trace"));
        assertEquals("I am a file, not a folder", Files.readString(blocked), "the user's file is left alone");
    }

    /** SHOW-STOPPER: a sink that itself throws (disk full) must not make the failing request fail twice. */
    @Test void aThrowingSinkIsSwallowed() {
        ProcessLog.setSink(e -> { throw new IllegalStateException("disk full"); });
        ProcessLog.setTraceSink(t -> { throw new IllegalStateException("disk full"); });
        assertDoesNotThrow(() -> ProcessLog.error(ProcessLog.JAVA, "a", "b"));
        assertDoesNotThrow(() -> ProcessLog.exception(ProcessLog.JAVA, "a", new RuntimeException("x")));
    }

    /** ABNORMAL: callers pass null for everything when a handler has nothing better. */
    @Test void nullsEverywhereAreHarmless() {
        AnomalyFolder f = new AnomalyFolder(tmp.resolve("n")); f.init();
        assertDoesNotThrow(() -> ProcessLog.exception(null, null, null));
        assertDoesNotThrow(() -> ProcessLog.record(null, null, null, null, -1));
        assertDoesNotThrow(() -> f.append(null));
        assertFalse(f.appendTrace("T", null));
        assertDoesNotThrow(() -> f.appendRaw("Errors.log", null));
    }

    /** EXCEPTION: an exception whose own getMessage() throws (seen in broken drivers) must still be logged, not lose the real failure. */
    @Test void anExceptionWhoseMessageThrowsIsStillLogged() throws IOException {
        AnomalyFolder f = new AnomalyFolder(tmp.resolve("m")); f.init();
        ProcessLog.setSink(f::append); ProcessLog.setTraceSink(t -> f.appendTrace("T", t));
        RuntimeException bad = new RuntimeException("x") { @Override public String getMessage() { throw new IllegalStateException("no message"); } };
        assertDoesNotThrow(() -> ProcessLog.exception(ProcessLog.JAVA, "driver", bad));
        assertTrue(Files.readString(f.dir().resolve("Errors.log")).contains("exception.driver"));
    }

    /** ERROR / security: a line with CR-LF must not forge a second log line ("log injection"), and a huge detail must not fill the disk. */
    @Test void newLinesAndHugeDetailCannotForgeOrFloodTheLog() throws IOException {
        AnomalyFolder f = new AnomalyFolder(tmp.resolve("i")); f.init(); ProcessLog.setSink(f::append);
        ProcessLog.error(ProcessLog.WEB, "ui.js", "bad\r\n2099-01-01 00:00:00 PROCESS [JAVA] update.fake forged " + "x".repeat(50_000));
        String errors = Files.readString(f.dir().resolve("Errors.log"));
        assertEquals(1, (int) errors.lines().count(), "one event is one line");
        assertTrue(errors.length() < 2_000, "the detail is cut: " + errors.length());
    }

    /** ABNORMAL: many requests at once (a customer rush) - every line arrives whole, none is mixed with another. */
    @Test void parallelWritersDoNotCorruptTheFiles() throws Exception {
        AnomalyFolder f = new AnomalyFolder(tmp.resolve("p")); f.init(); ProcessLog.setSink(f::append);
        int threads = 8, each = 100; CountDownLatch go = new CountDownLatch(1), done = new CountDownLatch(threads);
        for (int t = 0; t < threads; t++) { int id = t; new Thread(() -> { try { go.await(); } catch (InterruptedException ignored) { }
            for (int i = 0; i < each; i++) ProcessLog.error(ProcessLog.JAVA, "rush", "t" + id + "-" + i); done.countDown(); }).start(); }
        go.countDown(); done.await();
        List<String> lines = Files.readAllLines(f.dir().resolve("Errors.log"));
        assertEquals(threads * each, lines.size());
        assertTrue(lines.stream().allMatch(l -> l.contains("rush") && l.matches(".*t\\d+-\\d+\\s*$")), "no line is cut or mixed");
    }

    /** SHOW-STOPPER: a stack trace of 5 MB (a StackOverflowError) must rotate the file, not fill the disk. */
    @Test void hugeTracesRotateAndNeverGrowWithoutLimit() throws IOException {
        AnomalyFolder small = new AnomalyFolder(tmp.resolve("r"), 1_000);
        for (int i = 0; i < 50; i++) small.appendTrace("T", "frame ".repeat(100));
        assertTrue(Files.size(small.dir().resolve("Exceptions.log")) < 2_000);
        assertTrue(Files.exists(small.dir().resolve("Exceptions.log.old")));
    }

    // ---- browser line rules: the browser is untrusted ----

    /** ERROR / security: the browser may send anything as the action name (script, path, 10 000 characters, emoji). It becomes ui.unknown. */
    @Test void hostileActionNamesBecomeUnknown() {
        for (String s : new String[] {"../../etc/passwd", "<script>", "a".repeat(10_000), "பெயர்", "x y", "", "  ", "UPPER;DROP"})
            assertEquals("ui.unknown", ClientLogRules.actionOf("i", s), s.length() > 40 ? "long name" : s);
        assertEquals("exception.ui.unknown", ClientLogRules.actionOf("x", "<script>"), "an exception from the browser still lands in Exceptions.log");
    }

    /** ABNORMAL: the PC clock jumps backwards (daylight / manual change). The limiter must neither crash nor let everything through for ever. */
    @Test void limiterSurvivesAClockGoingBackwards() {
        var l = new ClientLogRules.Limiter(); int ok = 0;
        for (int i = 0; i < 300; i++) if (l.allow(1_000_000L - i)) ok++;
        assertEquals(ClientLogRules.MAX_PER_MINUTE, ok);
    }

    /** SHOW-STOPPER: the limiter is called by many request threads at once; it must never hand out more than its limit. */
    @Test void limiterIsExactUnderParallelCalls() throws Exception {
        var l = new ClientLogRules.Limiter(); AtomicInteger ok = new AtomicInteger(); List<Thread> ts = new ArrayList<>();
        for (int t = 0; t < 8; t++) { Thread th = new Thread(() -> { for (int i = 0; i < 100; i++) if (l.allow(5_000)) ok.incrementAndGet(); }); ts.add(th); th.start(); }
        for (Thread th : ts) th.join();
        assertEquals(ClientLogRules.MAX_PER_MINUTE, ok.get());
    }

    /** DOCUMENTED CHOICE: only the letters e / x are failures; an unknown letter is a page bug, not a failure, so it is INFO (real failures always use e or x). */
    @Test void onlyEAndXAreFailures() {
        assertEquals("ERROR", ClientLogRules.levelOf("e")); assertEquals("ERROR", ClientLogRules.levelOf("x"));
        assertEquals("INFO", ClientLogRules.levelOf("zzz")); assertEquals("INFO", ClientLogRules.levelOf(null));
    }

    // ---- request rules ----

    /** ABNORMAL: odd request lines (null method, null path, lower-case method, a query string with a token) must never throw or leak. */
    @Test void oddRequestsAreNamedSafely() {
        assertDoesNotThrow(() -> RunLogRules.actionFor(null, null, 500, false));
        assertDoesNotThrow(() -> RunLogRules.sourceFor(null));
        assertEquals("update.admin", RunLogRules.actionFor("post", "/api/admin/menu", 200, false), "method case does not matter");
        assertNotNull(RunLogRules.actionFor("GET", "/api/menu?token=SECRET", 200, false));
        assertFalse(RunLogRules.actionFor("GET", "/api/menu?token=SECRET", 200, false).contains("SECRET"));
    }
}
