package com.webnine.suryafishadda.v2.processlog;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;

/**
 * Run Anomolies/Errors.log (V2.2; was logs/suryafishadda-errors.log) - ONLY failures (ERROR entries): one short file to open when something broke. No warnings, no passing
 * notices. Kept small: past 5 MB it becomes suryafishadda-errors.log.old (one generation) and a fresh file starts. Plain Java.
 */
public final class ErrorFile {
    static final long MAX_BYTES = 5L * 1024 * 1024;
    private final Path file;
    private final long max;

    public ErrorFile(Path file) { this(file, MAX_BYTES); }
    ErrorFile(Path file, long max) { this.file = file; this.max = max; }

    /** Writes the entry when it is a failure; returns whether it was written. Never throws. */
    public synchronized boolean append(ProcessLog.Entry e) {
        if (e == null || !ProcessLog.ERROR.equals(e.level())) return false;
        try {
            if (file.getParent() != null) Files.createDirectories(file.getParent());
            if (Files.isRegularFile(file) && Files.size(file) > max) Files.move(file, file.resolveSibling(file.getFileName() + ".old"), StandardCopyOption.REPLACE_EXISTING);
            Files.writeString(file, e.time() + " " + ProcessLog.line(e) + System.lineSeparator(), StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            return true;
        } catch (IOException | RuntimeException ex) {
            return false;
        }
    }
}
