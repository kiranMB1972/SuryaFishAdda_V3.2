package com.webnine.suryafishadda.v2.processlog;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.LongAdder;
import java.util.function.Consumer;
import java.util.regex.Pattern;

/**
 * The process log (V2.0): one place where the helper processes of the application - R, Kong, Camel, Spring AI and the V2.0
 * microservices - write down what they did. Every entry goes (1) into the application's EXISTING log file (logs/suryafishadda.log,
 * through the sink that {@link ProcessLogBootstrap} installs) as one readable line, and (2) into a small in-memory history that the
 * Admin "Process log" tab reads.
 *
 * Line format in the log file (grep-friendly):
 *   PROCESS [R] report.finish ok 4120ms - eod_report.html made
 *   PROCESS [CAMEL] route.slow 812ms - route=housekeeping
 *
 * Plain Java on purpose (no Spring): old classes call the static methods with one line, and the unit tests need no application.
 * Levels: ERROR means a real FAILURE (an exception, a timeout, a 5xx, a process that could not start) and nothing else. Warnings (slow,
 * refused, rate-limited, fell back to the built-in reader) are WARN; routine actions and passing notices are INFO. Failures are ALSO
 * written to their own small file (logs/suryafishadda-errors.log, see {@link ErrorFile}) so a developer opens one short file to see only what broke.
 * Rule: NOTHING is skipped. Every action of every helper process becomes its own line in the log file - routine ones too (INFO),
 * slow ones WARN, failed ones ERROR. The in-memory history keeps the newest 1000 lines, and the warnings / errors ALSO in their own
 * shelf of 300, so a busy hour of routine lines can never push a problem out of the Admin tab.
 * Logging can never break the application: every method swallows its own problems.
 */
public final class ProcessLog {
    public static final String R = "R", KONG = "KONG", CAMEL = "CAMEL", AI = "AI", JAVA = "JAVA", WEB = "WEB";   // V2.2: WEB = what the pages (HTML / JS / CSS) report
    public static final String INFO = "INFO", WARN = "WARN", ERROR = "ERROR";

    public record Entry(long seq, String time, String source, String level, String action, String detail, long ms) {}

    private static final int MAX = 1000;
    private static final int MAX_PROBLEMS = 300;
    private static final int MAX_DETAIL = 300;
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    /** secrets never reach the log: password=..., token: ..., "apikey":"..." and Aiven / Twilio style keys */
    private static final Pattern SECRET = Pattern.compile("(?i)(password|passwd|pwd|token|secret|api[_-]?key|auth)(\"?\\s*[=:]\\s*\"?)[^\\s\"&,;]+");

    private static final Deque<Entry> BUFFER = new ArrayDeque<>();
    private static final Deque<Entry> PROBLEMS = new ArrayDeque<>();      // WARN + ERROR only
    private static final AtomicLong SEQ = new AtomicLong();
    private static final Map<String, LongAdder> COUNTERS = new ConcurrentHashMap<>();
    private static volatile Consumer<Entry> sink = e -> { };
    private static volatile Consumer<String> traceSink = t -> { };      // V2.2: full stack traces (Run Anomolies/Exceptions.log)

    private ProcessLog() {}

    /** The bootstrap plugs the real log file in here; without it (unit tests) entries only go to the history. */
    public static void setSink(Consumer<Entry> s) { sink = s == null ? e -> { } : s; }

    /** V2.2: the run-log service plugs the stack-trace file in here. */
    public static void setTraceSink(Consumer<String> s) { traceSink = s == null ? t -> { } : s; }

    /** V2.2: an exception. One ERROR line (action "exception.<what>", cause and the first of our own stack frames) and the full trace for Exceptions.log. */
    public static void exception(String source, String action, Throwable t) {
        try {
            record(source, ERROR, "exception." + action, describe(t), -1);
            java.io.StringWriter w = new java.io.StringWriter();
            if (t != null) { try { t.printStackTrace(new java.io.PrintWriter(w)); } catch (RuntimeException broken) { w.write(t.getClass().getName() + ": (stack trace unavailable: " + broken.getClass().getSimpleName() + ")"); } }   // V2.2: a throwing getMessage() must not lose the failure
            String[] lines = w.toString().split("\n");
            StringBuilder sb = new StringBuilder("[" + source + "] " + action);
            for (int i = 0; i < lines.length && i < 40; i++) sb.append(System.lineSeparator()).append("    ").append(clean(lines[i].stripTrailing()));
            if (lines.length > 40) sb.append(System.lineSeparator()).append("    ... ").append(lines.length - 40).append(" more lines");
            traceSink.accept(sb.toString());
        } catch (RuntimeException ignored) { /* never */ }
    }

    /** V2.2: getMessage() of a broken driver / library exception may itself throw: the real failure is still logged. */
    private static String safeMessage(Throwable t) { try { return String.valueOf(t.getMessage()); } catch (RuntimeException e) { return "(message unavailable)"; } }

    /** "IllegalStateException: message at OrderService.place(OrderService.java:88)" - the first frame of our own code, else the first frame. */
    static String describe(Throwable t) {
        if (t == null) return "unknown exception";
        StackTraceElement[] st = t.getStackTrace();
        StackTraceElement at = null;
        for (StackTraceElement f : st) if (f.getClassName().startsWith("com.webnine")) { at = f; break; }
        if (at == null && st.length > 0) at = st[0];
        return t.getClass().getSimpleName() + ": " + safeMessage(t) + (at == null ? "" : " at " + at.getClassName().substring(at.getClassName().lastIndexOf('.') + 1) + "." + at.getMethodName() + "(" + at.getFileName() + ":" + at.getLineNumber() + ")");
    }

    // ---------------------------------------------------------------- writing
    public static void info(String source, String action, String detail) { record(source, INFO, action, detail, -1); }
    public static void info(String source, String action, String detail, long ms) { record(source, INFO, action, detail, ms); }
    public static void warn(String source, String action, String detail) { record(source, WARN, action, detail, -1); }
    public static void warn(String source, String action, String detail, long ms) { record(source, WARN, action, detail, ms); }
    public static void error(String source, String action, String detail) { record(source, ERROR, action, detail, -1); }
    public static void error(String source, String action, String detail, long ms) { record(source, ERROR, action, detail, ms); }

    public static void record(String source, String level, String action, String detail, long ms) {
        try {
            Entry e = new Entry(SEQ.incrementAndGet(), ZonedDateTime.now(INDIA).format(STAMP), source, level, action, clean(detail), ms);
            synchronized (BUFFER) {
                BUFFER.addLast(e); while (BUFFER.size() > MAX) BUFFER.removeFirst();
                if (rank(level) >= 1) { PROBLEMS.addLast(e); while (PROBLEMS.size() > MAX_PROBLEMS) PROBLEMS.removeFirst(); }
            }
            sink.accept(e);
        } catch (RuntimeException ignored) { /* logging must never stop the app */ }
    }

    /** Running totals for the 10-minute summary line. These are IN ADDITION to the per-action lines, never instead of them. */
    public static void count(String key) { try { COUNTERS.computeIfAbsent(key, k -> new LongAdder()).increment(); } catch (RuntimeException ignored) { /* never */ } }

    // ---------------------------------------------------------------- reading
    /** Newest first. source null/"" = all; minLevel INFO / WARN / ERROR. */
    public static List<Entry> recent(String source, String minLevel, int limit) {
        int rank = rank(minLevel), max = Math.max(1, Math.min(limit, MAX));
        List<Entry> out = new ArrayList<>();
        synchronized (BUFFER) {
            var it = (rank >= 1 ? PROBLEMS : BUFFER).descendingIterator();
            while (it.hasNext() && out.size() < max) {
                Entry e = it.next();
                if ((source == null || source.isBlank() || e.source().equalsIgnoreCase(source)) && rank(e.level()) >= rank) out.add(e);
            }
        }
        return out;
    }

    /** Counters since the last summary (sorted by name). */
    public static Map<String, Long> counters() {
        Map<String, Long> m = new TreeMap<>();
        COUNTERS.forEach((k, v) -> m.put(k, v.sum()));
        return m;
    }

    /** Takes the counters and starts them again from zero (the 10-minute summary line). */
    public static Map<String, Long> drainCounters() {
        Map<String, Long> m = new TreeMap<>();
        COUNTERS.forEach((k, v) -> { long n = v.sumThenReset(); if (n > 0) m.put(k, n); });
        return m;
    }

    // ---------------------------------------------------------------- formatting
    /** The one line written into the existing log file. */
    public static String line(Entry e) {
        return "PROCESS [" + e.source() + "] " + e.action() + (e.ms() >= 0 ? " " + e.ms() + "ms" : "") + (e.detail().isEmpty() ? "" : " - " + e.detail());
    }

    /** One line, no secrets, no longer than 300 characters. */
    static String clean(String s) {
        if (s == null) return "";
        String t = SECRET.matcher(s.replace('\r', ' ').replace('\n', ' ')).replaceAll("$1$2***").trim();
        return t.length() > MAX_DETAIL ? t.substring(0, MAX_DETAIL) + "..." : t;
    }

    static int rank(String level) { return ERROR.equalsIgnoreCase(level) ? 2 : WARN.equalsIgnoreCase(level) ? 1 : 0; }

    /** The last lines of a text file (the R script's own output) as one string; "" when it cannot be read. */
    public static String tail(Path file, int lines) {
        try {
            List<String> all = Files.readAllLines(file, StandardCharsets.UTF_8);
            List<String> last = all.subList(Math.max(0, all.size() - Math.max(1, lines)), all.size());
            return String.join(" | ", last.stream().map(String::trim).filter(x -> !x.isEmpty()).toList());
        } catch (IOException | RuntimeException e) {
            return "";
        }
    }

    /** For tests only. */
    public static void reset() {
        synchronized (BUFFER) { BUFFER.clear(); PROBLEMS.clear(); }
        COUNTERS.clear();
        SEQ.set(0);
        sink = e -> { };
        traceSink = t -> { };
    }
}
