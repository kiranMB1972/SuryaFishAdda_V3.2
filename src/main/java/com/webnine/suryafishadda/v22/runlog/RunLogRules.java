package com.webnine.suryafishadda.v22.runlog;

import com.webnine.suryafishadda.v2.processlog.ProcessLog;

import java.util.Locale;

/** Plain-Java rules of the request logger: what a request is called in the log. */
public final class RunLogRules {
    private RunLogRules() {}

    /** /api/customer/orders -> customer ; /api/menu -> menu ; /api/admin/menu/x -> admin ; others -> misc */
    public static String areaOf(String path) {
        if (path == null || !path.startsWith("/api/")) return "misc";
        String rest = path.substring(5);
        int slash = rest.indexOf('/');
        String a = (slash < 0 ? rest : rest.substring(0, slash)).replaceAll("[^A-Za-z0-9_-]", "");
        return a.isEmpty() ? "misc" : a.toLowerCase(Locale.ROOT);
    }

    /** html / js / css / png ... of a page request; "/" is the HTML page. */
    public static String extOf(String path) {
        if (path == null) return "other";
        String p = path.endsWith("/") ? path + "index.html" : path;
        int dot = p.lastIndexOf('.'), slash = p.lastIndexOf('/');
        if (dot < 0 || dot < slash) return "html";                                   // "#/order" style pages are served by index.html
        String e = p.substring(dot + 1).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        return e.isEmpty() || e.length() > 5 ? "other" : e;
    }

    /** The action name of one request. Successful changes are "update.<area>" (they are copied to Run Anomolies/Updates.log). */
    public static String actionFor(String method, String path, int status, boolean threw) {
        String m = method == null ? "GET" : method.toUpperCase(Locale.ROOT);
        if (path == null || !path.startsWith("/api/")) return "static." + extOf(path);
        String area = areaOf(path);
        boolean change = !m.equals("GET") && !m.equals("HEAD") && !m.equals("OPTIONS");
        boolean quiet = path.startsWith("/api/voice/") || path.startsWith("/api/auth/");   // parsing a spoken order or logging in changes nothing worth an update line
        return (change && !quiet && !threw && status < 400 ? "update." : "api.") + area;
    }

    public static String sourceFor(String path) { return path != null && path.startsWith("/api/") ? ProcessLog.JAVA : ProcessLog.WEB; }
}
