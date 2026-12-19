package com.webnine.suryafishadda.v2.processlog;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Turns one line of Kong's log (the docker output of the gateway) into a process-log entry. Plain Java. */
public final class KongLogParser {
    /** access log (nginx style):  172.17.0.1 - - [09/Dec/2026:08:12:01 +0000] "POST /api/customer/orders HTTP/1.1" 429 56 "-" "Mozilla/5.0" */
    private static final Pattern ACCESS = Pattern.compile("\"([A-Z]+) (\\S+) HTTP/[\\d.]+\" (\\d{3}) ");
    /** error log:  2026/12/09 08:12:01 [error] 1234#0: *5 connect() failed ... */
    private static final Pattern ERRLOG = Pattern.compile("\\[(warn|error|crit|alert|emerg)\\] (.*)");

    public record Parsed(String level, String action, String detail) {}

    private KongLogParser() {}

    public static Optional<Parsed> parse(String line) {
        if (line == null || line.isBlank()) return Optional.empty();
        Matcher a = ACCESS.matcher(line);
        if (a.find()) {
            String method = a.group(1), path = a.group(2);
            int status = Integer.parseInt(a.group(3));
            String q = path.indexOf('?') >= 0 ? path.substring(0, path.indexOf('?')) : path;       // query strings may carry a token: never logged
            if (status == 429) return Optional.of(new Parsed(ProcessLog.WARN, "gateway.rate-limited", method + " " + q + " -> 429 (too many requests from one address)"));
            if (status >= 500) return Optional.of(new Parsed(ProcessLog.ERROR, "gateway.upstream-error", method + " " + q + " -> " + status));
            if (status == 413) return Optional.of(new Parsed(ProcessLog.WARN, "gateway.too-large", method + " " + q + " -> 413"));
            if (status >= 400) return Optional.of(new Parsed(ProcessLog.INFO, "gateway.client-error", method + " " + q + " -> " + status));
            return Optional.of(new Parsed(ProcessLog.INFO, "gateway.request", method + " " + q + " -> " + status));      // successful requests are logged too
        }
        Matcher e = ERRLOG.matcher(line);
        if (e.find()) {
            String lvl = e.group(1).equals("warn") ? ProcessLog.WARN : ProcessLog.ERROR;
            String msg = e.group(2);
            String action = msg.contains("connect()") || msg.contains("upstream") ? "gateway.cannot-reach-app" : "gateway.error";
            return Optional.of(new Parsed(lvl, action, msg));
        }
        return Optional.empty();
    }
}
