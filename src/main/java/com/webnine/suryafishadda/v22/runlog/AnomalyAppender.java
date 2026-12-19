package com.webnine.suryafishadda.v22.runlog;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.classic.spi.ThrowableProxyUtil;
import ch.qos.logback.core.AppenderBase;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Catches every ERROR (warnings are ignored) of every library and class that logs through Spring's logging (Spring, Hibernate, Camel, Tomcat, Spring AI and our own
 * services) and copies it into the Run Anomolies folder. The main log file already has these lines too; this only adds the separate folder.
 * The "process" logger (our own process log, written by ProcessLogBootstrap) is skipped so nothing is written twice.
 */
public class AnomalyAppender extends AppenderBase<ILoggingEvent> {
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneId.of("Asia/Kolkata"));
    private final AnomalyFolder folder;

    public AnomalyAppender(AnomalyFolder folder) { this.folder = folder; }

    @Override
    protected void append(ILoggingEvent ev) {
        try {
            if ("process".equals(ev.getLoggerName()) || ev.getLevel().toInt() < Level.ERROR_INT) return;      // warnings are ignored here (they stay in the main log)
            String time = STAMP.format(Instant.ofEpochMilli(ev.getTimeStamp()));
            String msg = ev.getFormattedMessage() == null ? "" : ev.getFormattedMessage().replace('\r', ' ').replace('\n', ' ');
            String line = time + " ERROR [SPRING] " + shortName(ev.getLoggerName()) + " - " + (msg.length() > 400 ? msg.substring(0, 400) + "..." : msg);
            folder.appendRaw(AnomalyFolder.ERRORS, line);
            if (ev.getThrowableProxy() != null) folder.appendTrace(time, shortName(ev.getLoggerName()) + " " + trim(ThrowableProxyUtil.asString(ev.getThrowableProxy())));
        } catch (RuntimeException ignored) { /* logging must never stop the app */ }
    }

    static String shortName(String logger) { int i = logger == null ? -1 : logger.lastIndexOf('.'); return i < 0 || logger == null ? String.valueOf(logger) : logger.substring(i + 1); }

    /** the first 40 lines of a stack trace */
    static String trim(String trace) {
        if (trace == null) return "";
        String[] lines = trace.split("\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < lines.length && i < 40; i++) sb.append(i == 0 ? "" : System.lineSeparator()).append("    ").append(lines[i].stripTrailing());
        if (lines.length > 40) sb.append(System.lineSeparator()).append("    ... ").append(lines.length - 40).append(" more lines");
        return System.lineSeparator() + sb;
    }
}
