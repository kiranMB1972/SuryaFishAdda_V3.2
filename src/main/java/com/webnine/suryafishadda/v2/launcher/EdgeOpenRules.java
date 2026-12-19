package com.webnine.suryafishadda.v2.launcher;

import java.util.regex.Pattern;

/** Plain-Java rules of the launcher microservice: who may ask for Edge to open, and which address is opened. */
public final class EdgeOpenRules {
    private static final Pattern ROUTE = Pattern.compile("^#?/?[A-Za-z0-9/_-]{0,40}$");

    private EdgeOpenRules() {}

    /** Only this PC itself (the command window's link, a browser on the same machine) may open Edge - never a phone or another computer. */
    public static boolean isThisPc(String remoteAddr) {
        if (remoteAddr == null) return false;
        return remoteAddr.equals("127.0.0.1") || remoteAddr.equals("::1") || remoteAddr.equals("0:0:0:0:0:0:0:1");
    }

    /** "#/admin" style page route, letters / digits / slash only. Anything else becomes the home page. */
    public static String safeRoute(String route) {
        if (route == null || route.isBlank() || !ROUTE.matcher(route).matches()) return "";
        String r = route.startsWith("#") ? route : "#" + (route.startsWith("/") ? route : "/" + route);
        return r.equals("#") || r.equals("#/") ? "" : r;
    }

    public static String url(int port, String route) { return "http://localhost:" + port + "/" + safeRoute(route); }
}
