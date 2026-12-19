package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/** V2.2 run-log: what goes into which file of the "Run Anomolies" folder, and the rules for requests and browser lines. */
class RunLogTest {
    @TempDir Path tmp;
    AnomalyFolder folder;

    @BeforeEach void setUp() {
        ProcessLog.reset();
        folder = new AnomalyFolder(tmp.resolve("Run Anomolies"));
        folder.init();
        ProcessLog.setSink(folder::append);
        ProcessLog.setTraceSink(t -> folder.appendTrace("T", t));
    }
    @AfterEach void tearDown() { ProcessLog.reset(); }

    private String read(String f) throws IOException { Path p = folder.dir().resolve(f); return Files.exists(p) ? Files.readString(p) : ""; }

    @Test void folderAndReadMeAreMade() { assertTrue(Files.isDirectory(folder.dir())); assertTrue(Files.exists(folder.dir().resolve("READ_ME.txt"))); }

    @Test void routineLinesStayOutOfTheFolder() throws IOException {
        ProcessLog.info(ProcessLog.JAVA, "api.menu", "GET /api/menu -> 200", 5);
        ProcessLog.info(ProcessLog.WEB, "static.js", "GET /assets/index.js -> 200", 3);
        for (String f : new String[] {"Errors.log", "Exceptions.log", "Updates.log"}) assertEquals("", read(f), f);
    }

    @Test void errorGoesToErrorsOnly() throws IOException {
        ProcessLog.error(ProcessLog.R, "report.fail", "Rscript exit 1");
        assertTrue(read("Errors.log").contains("report.fail"));
        assertEquals("", read("Exceptions.log"));
    }

    @Test void warningsAreIgnoredInTheFolder() throws IOException {
        ProcessLog.warn(ProcessLog.JAVA, "api.refused", "E_CLOSED (409)");
        ProcessLog.warn(ProcessLog.WEB, "ui.long-task", "busy 400 ms");
        for (String f : new String[] {"Errors.log", "Exceptions.log", "Updates.log", "Warnings.log"}) assertEquals("", read(f), f);
        assertTrue(AnomalyFolder.filesFor(new ProcessLog.Entry(1, "t", "JAVA", "WARN", "api.refused", "d", -1)).isEmpty());
    }

    @Test void exceptionGoesToErrorsAndExceptionsWithItsStackTrace() throws IOException {
        ProcessLog.exception(ProcessLog.JAVA, "request", new IllegalStateException("boom"));
        assertTrue(read("Errors.log").contains("exception.request"));
        String ex = read("Exceptions.log");
        assertTrue(ex.contains("exception.request") && ex.contains("IllegalStateException") && ex.contains("boom"), ex);
        assertTrue(ex.contains("TRACE") && ex.contains("RunLogTest"), "the full stack trace is in the file");
    }

    @Test void updatesGoToUpdatesFile() throws IOException {
        ProcessLog.info(ProcessLog.JAVA, "update.startup", "Surya Fish Adda V2.2 started");
        ProcessLog.info(ProcessLog.JAVA, "update.admin", "POST /api/admin/menu -> 200");
        String u = read("Updates.log");
        assertTrue(u.contains("update.startup") && u.contains("update.admin"));
        assertEquals("", read("Errors.log"));
    }

    @Test void secretsNeverReachTheFolder() throws IOException {
        ProcessLog.error(ProcessLog.JAVA, "x", "login failed password=hunter2 token: abc123");
        String e = read("Errors.log");
        assertFalse(e.contains("hunter2") || e.contains("abc123"), e);
    }

    @Test void aBigFileRotatesToOldAndStartsFresh() throws IOException {
        AnomalyFolder small = new AnomalyFolder(tmp.resolve("small"), 200);
        for (int i = 0; i < 20; i++) small.appendRaw("Updates.log", "line " + i + " ................................................");
        assertTrue(Files.exists(small.dir().resolve("Updates.log.old")));
        assertTrue(Files.size(small.dir().resolve("Updates.log")) < 600);
    }

    @Test void filesForRouting() {
        var e = new ProcessLog.Entry(1, "t", "JAVA", "ERROR", "exception.ui.js", "d", -1);
        assertEquals(java.util.List.of("Errors.log", "Exceptions.log"), AnomalyFolder.filesFor(e));
        assertTrue(AnomalyFolder.filesFor(null).isEmpty());
    }

    // ---- request rules ----
    @Test void requestNames() {
        assertEquals("api.customer", RunLogRules.actionFor("GET", "/api/customer/orders", 200, false));
        assertEquals("update.customer", RunLogRules.actionFor("POST", "/api/customer/orders", 200, false));
        assertEquals("api.customer", RunLogRules.actionFor("POST", "/api/customer/orders", 409, false), "a refused change is not an update");
        assertEquals("api.voice", RunLogRules.actionFor("POST", "/api/voice/parse", 200, false), "parsing a spoken order changes nothing");
        assertEquals("update.admin", RunLogRules.actionFor("PUT", "/api/admin/menu/FISH_FRY", 200, false));
        assertEquals("static.js", RunLogRules.actionFor("GET", "/assets/index-Cetz6BOL.js", 200, false));
        assertEquals("static.css", RunLogRules.actionFor("GET", "/assets/index-ChTE9wOt.css", 200, false));
        assertEquals("static.html", RunLogRules.actionFor("GET", "/", 200, false));
        assertEquals("static.html", RunLogRules.actionFor("GET", "/index.html", 200, false));
        assertEquals(ProcessLog.WEB, RunLogRules.sourceFor("/assets/a.js")); assertEquals(ProcessLog.JAVA, RunLogRules.sourceFor("/api/menu"));
    }

    // ---- browser lines ----
    @Test void browserLevelsAndNames() {
        assertEquals("INFO", ClientLogRules.levelOf("i")); assertEquals("WARN", ClientLogRules.levelOf("w"));
        assertEquals("ERROR", ClientLogRules.levelOf("e")); assertEquals("ERROR", ClientLogRules.levelOf("x")); assertEquals("INFO", ClientLogRules.levelOf(null));
        assertEquals("ui.page-view", ClientLogRules.actionOf("i", "page-view"));
        assertEquals("exception.ui.js-error", ClientLogRules.actionOf("x", "js-error"));
        assertEquals("ui.unknown", ClientLogRules.actionOf("i", "Bad Name; drop table"));
        assertEquals("ui.unknown", ClientLogRules.actionOf("i", null));
    }

    @Test void aBrowserExceptionLandsInExceptionsLog() throws IOException {
        ProcessLog.record(ProcessLog.WEB, ClientLogRules.levelOf("x"), ClientLogRules.actionOf("x", "js-error"), "TypeError: x is undefined at index.js:1:2", -1);
        assertTrue(read("Exceptions.log").contains("exception.ui.js-error"));
        assertTrue(read("Errors.log").contains("exception.ui.js-error"));
    }

    @Test void limiterStopsAFloodAndStartsAgainNextMinute() {
        var l = new ClientLogRules.Limiter();
        int ok = 0; for (int i = 0; i < 400; i++) if (l.allow(1000)) ok++;
        assertEquals(ClientLogRules.MAX_PER_MINUTE, ok); assertEquals(400 - ClientLogRules.MAX_PER_MINUTE, l.dropped());
        assertTrue(l.allow(1000 + 60_001)); assertEquals(0, l.dropped());
    }
}
