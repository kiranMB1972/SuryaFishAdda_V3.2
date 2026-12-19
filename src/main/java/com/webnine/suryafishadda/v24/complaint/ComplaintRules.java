package com.webnine.suryafishadda.v24.complaint;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V2.4 microservice "complaint log" - plain-Java rules (no Spring; tested with plain JUnit).
 * Owner, Dec 10 2026: "add a log link to the admin panel for complaint analysis". A customer complains ("my token 14 never came",
 * "the screen said error at 8 pm"): the admin types the token number and/or a word and a day, and gets, from the logs the app already writes:
 *   1. the ORDER's own lines (every line that names that token on that day: confirmed, cooking, ready, paid ...),
 *   2. the PROBLEMS around it (every WARN / ERROR / exception within N minutes of the order's first and last line),
 *   3. the day's totals (how many info / warning / error lines), so a bad day stands out at once.
 * Reads Spring's standard log lines: "2026-12-10T20:05:11.123+05:30  INFO 4242 --- [...] logger : message". Lines without a time
 * (stack-trace lines) belong to the line above them.
 */
public final class ComplaintRules {
    private ComplaintRules() {}

    public record Line(String file, int no, String time, String level, String text) {}
    public record Result(List<Line> order, List<Line> problems, Map<String, Integer> totals, int scanned, String note) {}

    public static final int MAX_ORDER = 300, MAX_PROBLEMS = 300, MAX_TEXT = 600;

    private static final Pattern STAMP = Pattern.compile("^(\\d{4}-\\d{2}-\\d{2})[T ](\\d{2}:\\d{2}:\\d{2})");
    private static final Pattern LEVEL = Pattern.compile("\\b(ERROR|WARN|INFO|DEBUG|TRACE)\\b");

    static String levelOf(String s) { Matcher m = LEVEL.matcher(s.length() > 80 ? s.substring(0, 80) : s); return m.find() ? m.group(1) : ""; }

    /** "Token 14 confirmed", "token 14", "token=14", "#14 " - the ways a token appears in the logs. Never matches 140 when looking for 14. */
    static boolean namesToken(String low, int token) {
        Pattern p = Pattern.compile("(?:token[\\s=:#]*|#)" + token + "(?!\\d)");
        return p.matcher(low).find();
    }

    static boolean hasWords(String low, String words) {
        if (words == null || words.isBlank()) return false;
        for (String w : words.toLowerCase(Locale.ROOT).trim().split("\\s+")) if (!low.contains(w)) return false;
        return true;
    }

    /**
     * Analyses the lines of one file (call once per file, then {@link #merge}). day = "2026-12-10". token may be null; words may be empty.
     * windowMinutes = how far before / after the order a problem still counts as "around it".
     */
    public static Result analyse(String file, List<String> lines, String day, Integer token, String words, int windowMinutes) {
        List<Line> order = new ArrayList<>(), problems = new ArrayList<>();
        Map<String, Integer> totals = new LinkedHashMap<>();
        totals.put("INFO", 0); totals.put("WARN", 0); totals.put("ERROR", 0);
        if (lines == null) return new Result(order, problems, totals, 0, "");
        boolean wantOrder = token != null || (words != null && !words.isBlank());
        String curDay = null, curTime = null, curLevel = "";
        List<Line> dayProblems = new ArrayList<>();
        int scanned = 0;
        for (int i = 0; i < lines.size(); i++) {
            String s = lines.get(i);
            if (s == null) continue;
            Matcher m = STAMP.matcher(s);
            if (m.find()) { curDay = m.group(1); curTime = m.group(2); curLevel = levelOf(s); }
            else if (curDay == null) continue;                                       // a stray line before the first dated one
            if (!day.equals(curDay)) continue;
            scanned++;
            String text = s.length() > MAX_TEXT ? s.substring(0, MAX_TEXT) + "..." : s;
            if (m.find(0) && totals.containsKey(curLevel)) totals.merge(curLevel, 1, Integer::sum);
            String low = s.toLowerCase(Locale.ROOT);
            boolean mine = wantOrder && (token == null || namesToken(low, token)) && (words == null || words.isBlank() || hasWords(low, words));
            if (mine && order.size() < MAX_ORDER) order.add(new Line(file, i + 1, curTime, curLevel, text));
            boolean problem = curLevel.equals("ERROR") || curLevel.equals("WARN") || low.contains("exception");
            if (problem) dayProblems.add(new Line(file, i + 1, curTime, curLevel.isEmpty() ? "ERROR" : curLevel, text));
        }
        if (!order.isEmpty()) {
            int from = secs(order.get(0).time()) - windowMinutes * 60, to = secs(order.get(order.size() - 1).time()) + windowMinutes * 60;
            dayProblems.stream().filter(p -> secs(p.time()) >= from && secs(p.time()) <= to).limit(MAX_PROBLEMS).forEach(problems::add);
        } else if (!wantOrder) {
            dayProblems.stream().limit(MAX_PROBLEMS).forEach(problems::add);         // no token / word: the whole day's problems
        }
        return new Result(order, problems, totals, scanned, "");
    }

    static int secs(String hhmmss) {
        if (hhmmss == null || hhmmss.length() < 8) return 0;
        try { return Integer.parseInt(hhmmss.substring(0, 2)) * 3600 + Integer.parseInt(hhmmss.substring(3, 5)) * 60 + Integer.parseInt(hhmmss.substring(6, 8)); }
        catch (NumberFormatException e) { return 0; }
    }

    /** Joins the results of several files: lines in time order, totals added up, caps kept. */
    public static Result merge(List<Result> parts, String note) {
        List<Line> order = new ArrayList<>(), problems = new ArrayList<>();
        Map<String, Integer> totals = new LinkedHashMap<>();
        totals.put("INFO", 0); totals.put("WARN", 0); totals.put("ERROR", 0);
        int scanned = 0;
        for (Result r : parts) {
            order.addAll(r.order()); problems.addAll(r.problems()); scanned += r.scanned();
            r.totals().forEach((k, v) -> totals.merge(k, v, Integer::sum));
        }
        java.util.Comparator<Line> byTime = java.util.Comparator.comparing(l -> l.time() == null ? "" : l.time());
        order.sort(byTime); problems.sort(byTime);
        return new Result(order.stream().limit(MAX_ORDER).toList(), dedupe(problems).stream().limit(MAX_PROBLEMS).toList(), totals, scanned, note);
    }

    /** The same failure is often written to the main log AND to Run Anomolies: show it once. */
    static List<Line> dedupe(List<Line> ls) {
        List<Line> out = new ArrayList<>();
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (Line l : ls) { String k = l.time() + "|" + l.text().replaceFirst("^\\S+\\s+", "").trim(); if (seen.add(k)) out.add(l); }
        return out;
    }

    /** "10-Dec-2026" or "2026-12-10" -> "2026-12-10"; null for anything else. */
    public static String isoDay(String raw) {
        if (raw == null) return null;
        String s = raw.strip();
        if (s.matches("\\d{4}-\\d{2}-\\d{2}")) return s;
        try { return java.time.LocalDate.parse(s, java.time.format.DateTimeFormatter.ofPattern("dd-MMM-yyyy", Locale.ENGLISH)).toString(); }
        catch (Exception e) { return null; }
    }

    /** Rotated log files of that day ("suryafishadda.log.2026-12-10.0.gz") - only those are opened, never every old file. */
    public static boolean rotatedOfDay(String fileName, String day) { return fileName != null && fileName.startsWith("suryafishadda.log." + day + "."); }

}
