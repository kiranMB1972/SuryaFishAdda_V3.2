package com.webnine.suryafishadda.v2.processlog;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

/** The failures-only file: warnings and passing notices never get in. */
class ErrorFileTest {
    private static ProcessLog.Entry e(String level) { return new ProcessLog.Entry(1, "2026-12-09 13:00:00", "R", level, "report.failed", "exit code 1", 12); }

    @Test void onlyFailuresAreWritten() throws Exception {
        Path dir = Files.createTempDirectory("errs");
        ErrorFile f = new ErrorFile(dir.resolve("errors.log"));
        assertFalse(f.append(e("INFO")));
        assertFalse(f.append(e("WARN")));
        assertFalse(Files.exists(dir.resolve("errors.log")));
        assertTrue(f.append(e("ERROR")));
        String text = Files.readString(dir.resolve("errors.log"));
        assertTrue(text.contains("PROCESS [R] report.failed 12ms - exit code 1"));
        assertEquals(1, text.lines().count());
    }

    @Test void theFileIsRotatedSoItStaysSmall() throws Exception {
        Path dir = Files.createTempDirectory("errs2");
        Path file = dir.resolve("errors.log");
        ErrorFile f = new ErrorFile(file, 200);
        for (int i = 0; i < 12; i++) f.append(e("ERROR"));
        assertTrue(Files.exists(dir.resolve("errors.log.old")));
        assertTrue(Files.size(file) <= 400);
    }

    @Test void aMissingFolderIsCreatedAndNullIsIgnored() throws Exception {
        Path dir = Files.createTempDirectory("errs3");
        ErrorFile f = new ErrorFile(dir.resolve("deep/er/errors.log"));
        assertTrue(f.append(e("ERROR")));
        assertFalse(f.append(null));
    }
}
