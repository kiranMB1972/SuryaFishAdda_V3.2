package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ErrorFile;
import com.webnine.suryafishadda.v2.processlog.ProcessLog;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.List;

/**
 * The "Run Anomolies" folder (V2.2, the folder name is spelled as the owner asked). Everything that is NOT a routine line goes into its own small file here,
 * so a developer opens one folder and sees only what needs attention. The main log (logs/suryafishadda.log) still has EVERYTHING, routine lines too.
 *
 *   Errors.log      every failure (level ERROR)
 *   Exceptions.log  every exception, with its stack trace (Java code, Spring / Hibernate / Camel errors and exceptions seen in the browser)
 *   Updates.log     every update: start-up and version, database UP/DOWN changes, every successful change made through the API (orders, menu, settings ...)
 *
 * Plain Java (no Spring), never throws: logging must not stop the application. Each file past 5 MB becomes NAME.old (one generation) and starts fresh.
 */
public final class AnomalyFolder {
    public static final String ERRORS = "Errors.log", EXCEPTIONS = "Exceptions.log", UPDATES = "Updates.log";   // warnings are deliberately NOT kept here (owner: warnings are ignored); they stay in logs/suryafishadda.log
    static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final String README = "READ_ME.txt";

    private final Path dir;
    private final long max;
    private final ErrorFile errors;

    public AnomalyFolder(Path dir) { this(dir, MAX_BYTES); }
    AnomalyFolder(Path dir, long max) { this.dir = dir; this.max = max; this.errors = new ErrorFile(dir.resolve(ERRORS)); }

    public Path dir() { return dir; }

    /** Which files an entry belongs in (it can be in more than one: an exception is also an error). Empty for routine lines. */
    public static List<String> filesFor(ProcessLog.Entry e) {
        List<String> out = new ArrayList<>(2);
        if (e == null) return out;
        String action = e.action() == null ? "" : e.action();
        if (ProcessLog.ERROR.equals(e.level())) out.add(ERRORS);
        if (action.startsWith("exception.")) out.add(EXCEPTIONS);
        if (action.startsWith("update.")) out.add(UPDATES);
        return out;
    }

    /** Makes the folder and a short READ_ME.txt the first time. */
    public void init() {
        try {
            Files.createDirectories(dir);
            Path r = dir.resolve(README);
            if (!Files.exists(r)) Files.writeString(r, String.join(System.lineSeparator(),
                    "Run Anomolies - only errors, exceptions and updates (warnings are ignored here). The full log (every action, routine too) is logs/suryafishadda.log.",
                    "",
                    "Errors.log      failures (something could not be done)",
                    "Exceptions.log  exceptions with their stack trace (server, Spring, Hibernate, Camel and browser)",
                    "Updates.log     updates (start-up, version, database UP/DOWN, every successful change)",
                    "",
                    "Line format: date time PROCESS [SOURCE] action duration - detail     (SOURCE = JAVA, WEB, R, KONG, CAMEL, AI, SPRING)",
                    "A file past 5 MB becomes NAME.log.old and a fresh one starts. Passwords and tokens are never written.", ""), StandardCharsets.UTF_8);
        } catch (IOException | RuntimeException ignored) { /* never */ }
    }

    /** Routes one process-log entry to its file(s). Returns how many files got it. */
    public int append(ProcessLog.Entry e) {
        int n = 0;
        for (String f : filesFor(e)) {
            String line = e.time() + " " + ProcessLog.line(e);
            if (ERRORS.equals(f)) { if (errors.append(e)) n++; }
            else if (write(f, line)) n++;
        }
        return n;
    }

    /** A stack trace (or any raw block) into Exceptions.log. */
    public boolean appendTrace(String time, String text) { return text != null && write(EXCEPTIONS, time + " TRACE " + text.replace("\r", "")); }

    /** One raw line (from the Spring / Hibernate / Camel log catcher) into the named file. */
    public boolean appendRaw(String file, String line) { return write(file, line); }

    private synchronized boolean write(String file, String text) {
        try {
            Files.createDirectories(dir);
            Path f = dir.resolve(file);
            if (Files.isRegularFile(f) && Files.size(f) > max) Files.move(f, f.resolveSibling(file + ".old"), StandardCopyOption.REPLACE_EXISTING);
            Files.writeString(f, text + System.lineSeparator(), StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return true;
        } catch (IOException | RuntimeException ex) {
            return false;
        }
    }
}
