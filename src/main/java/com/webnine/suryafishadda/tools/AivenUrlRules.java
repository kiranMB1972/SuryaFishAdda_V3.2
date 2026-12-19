package com.webnine.suryafishadda.tools;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V7.1 - one reader for AIVEN_JDBC_URL, shared by the DB status check (Build_all / Run_All) and the app itself (pure rules, JUnit tested).
 * Owner's PC, Dec 19 2026: the Windows variable held only the HOST NAME ("mysql-3e47...aivencloud.com") - Java then found no host and Build_all
 * printed a stack trace. Now every usual way of writing it is understood, and a wrong value gets a plain explanation, never a stack trace:
 *   jdbc:mysql://host:port/db?...   (the full form - kept as it is)     mysql://host:port/db     host:port     host:port/db     host + AIVEN_PORT
 * A value in quotes or with spaces/line ends around it is cleaned first.
 */
public final class AivenUrlRules {

    /** url = the JDBC address to use (null when it cannot be made); problem = what is wrong in plain words (null when fine); note = what was repaired. */
    public record Result(String url, String problem, String note) {
        public boolean ok() { return url != null; }
        /** The address is only a host name and no AIVEN_PORT is set: the batch files then ask for the port once (it is not a secret). */
        public boolean portMissing() { return problem != null && problem.contains(PORT_MISSING); }
    }

    public static final String PORT_MISSING = "the PORT is missing";
    public static final String DEFAULT_DB = "suryafishadda";
    private static final String TAIL = "?sslMode=REQUIRED&createDatabaseIfNotExist=true";
    private static final Pattern BARE = Pattern.compile("^([A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?)(?::(\\d{2,5}))?(?:/([A-Za-z0-9_$-]+))?(?:\\?.*)?$");

    /** raw = the AIVEN_JDBC_URL value; port / db = the optional AIVEN_PORT / AIVEN_DB values (may be null). */
    public static Result normalize(String raw, String port, String db) {
        String v = clean(raw);
        if (v.isEmpty()) return new Result(null, "AIVEN_JDBC_URL is empty.", null);
        if (v.regionMatches(true, 0, "jdbc:mysql://", 0, 13)) return checkFull(v);
        if (v.regionMatches(true, 0, "mysql://", 0, 8)) return checkFull("jdbc:" + v);
        if (v.contains("://") || v.contains(" ") || v.startsWith("jdbc:"))
            return new Result(null, "AIVEN_JDBC_URL is not a MySQL address (it starts with \"" + head(v) + "\").", null);
        Matcher m = BARE.matcher(v);
        if (!m.matches() || !m.group(1).contains("."))
            return new Result(null, "AIVEN_JDBC_URL is not an address (\"" + head(v) + "\").", null);
        String host = m.group(1);
        String p = m.group(3) != null ? m.group(3) : clean(port);
        if (p.isEmpty() || !p.matches("\\d{2,5}"))
            return new Result(null, "AIVEN_JDBC_URL holds only the host name (" + host + "): the PORT is missing.", null);
        String name = m.group(4) != null ? m.group(4) : (clean(db).isEmpty() ? DEFAULT_DB : clean(db));
        return new Result("jdbc:mysql://" + host + ":" + p + "/" + name + TAIL, null,
                "AIVEN_JDBC_URL had no jdbc:mysql:// form - completed to " + host + ":" + p + "/" + name);
    }

    private static Result checkFull(String v) {
        Matcher m = Pattern.compile("^jdbc:mysql://([^/:?]+)(?::(\\d+))?(?:/([^?]*))?.*$", Pattern.CASE_INSENSITIVE).matcher(v);
        if (!m.matches()) return new Result(null, "AIVEN_JDBC_URL is not written correctly (\"" + head(v) + "\").", null);
        return new Result(v, null, null);
    }

    /** host / port / database of a valid JDBC address (port 3306 and "" when not written). */
    public static String[] parts(String url) {
        Matcher m = Pattern.compile("^jdbc:mysql://([^/:?]+)(?::(\\d+))?(?:/([^?]*))?.*$", Pattern.CASE_INSENSITIVE).matcher(url == null ? "" : url);
        return m.matches() ? new String[]{m.group(1), m.group(2) == null ? "3306" : m.group(2), m.group(3) == null ? "" : m.group(3)} : null;
    }

    static String clean(String s) {
        if (s == null) return "";
        String t = s.trim();
        while (t.length() > 1 && ((t.startsWith("\"") && t.endsWith("\"")) || (t.startsWith("'") && t.endsWith("'")))) t = t.substring(1, t.length() - 1).trim();
        return t;
    }

    /** Never print a whole value (a wrong variable could hold a password): the first part only. */
    static String head(String s) { return s.length() <= 24 ? s : s.substring(0, 24) + "..."; }

    private AivenUrlRules() {}
}
