package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;

import java.util.regex.Pattern;

/** Plain-Java rules for the log lines the browser sends (HTML / JS / CSS behaviour): which level, which action name, how many per minute. */
public final class ClientLogRules {
    public static final int MAX_PER_MINUTE = 150, MAX_PER_BATCH = 50;
    private static final Pattern ACTION = Pattern.compile("[a-z0-9._-]{1,40}");

    private ClientLogRules() {}

    /** i = info, w = warning, e = error, x = exception. Anything else is info. */
    public static String levelOf(String kind) { return "e".equals(kind) || "x".equals(kind) ? ProcessLog.ERROR : "w".equals(kind) ? ProcessLog.WARN : ProcessLog.INFO; }

    /** "ui.<what>" ; an exception is "exception.ui.<what>" so it also lands in Exceptions.log. Unknown spellings become "ui.unknown". */
    public static String actionOf(String kind, String what) {
        String w = what == null ? "" : what.trim().toLowerCase();
        if (!ACTION.matcher(w).matches()) w = "unknown";
        return ("x".equals(kind) ? "exception.ui." : "ui.") + w;
    }

    /** A one-minute window: at most MAX_PER_MINUTE lines are taken, the rest are counted (so a broken page can never flood the log). */
    public static final class Limiter {
        private long windowStart = -1; private int taken, dropped;
        public synchronized boolean allow(long nowMs) {
            if (windowStart < 0 || nowMs - windowStart >= 60_000) { windowStart = nowMs; taken = 0; dropped = 0; }
            if (taken < MAX_PER_MINUTE) { taken++; return true; }
            dropped++; return false;
        }
        /** how many were dropped in this window (the controller logs ONE warning for the first drop) */
        public synchronized int dropped() { return dropped; }
    }
}
