package com.webnine.suryafishadda.v2.processlog;

/** Plain-Java rules of the V2.0 call logger. */
public final class V2CallRules {
    public static final long SLOW_MS = 800;

    private V2CallRules() {}

    /** /api/v2/narration/menu -> narration */
    public static String serviceOf(String uri) {
        if (uri == null) return "unknown";
        int i = uri.indexOf("/api/v2/");
        if (i < 0) return "unknown";
        String rest = uri.substring(i + 8);
        int slash = rest.indexOf('/');
        String s = slash < 0 ? rest : rest.substring(0, slash);
        return s.isBlank() ? "unknown" : s.replaceAll("[^A-Za-z0-9_-]", "");
    }

    public static String levelFor(int status, boolean threw, long ms) {
        if (threw || status >= 500) return ProcessLog.ERROR;
        if (status >= 400 || ms >= SLOW_MS) return ProcessLog.WARN;
        return ProcessLog.INFO;
    }
}
