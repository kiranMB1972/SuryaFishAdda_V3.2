package com.webnine.suryafishadda.v23.warmup;

import java.util.List;
import java.util.stream.Collectors;

/** Plain-Java rules of the warm-up (no Spring, so the unit test needs no application). */
public final class WarmupRules {
    private WarmupRules() {}

    /** The public, read-only pages the first customer opens. Order matters little: they are all asked at the same time. */
    public static List<String> paths() {
        return List.of("/", "/api/info", "/api/menu", "/api/welcome", "/api/v2/aquarium?lang=en", "/api/v2/narration/menu?lang=en");
    }

    /** Only same-machine, read-only addresses are ever warmed. */
    public static boolean isSafe(String base, String path) {
        return base != null && base.startsWith("http://localhost:") && path != null && path.startsWith("/") && !path.contains("..") && !path.contains("\\");
    }

    /** One line for the process log: how many answered and the slowest. */
    public static String summary(List<Long> millis, int failed) {
        List<Long> ok = millis == null ? List.of() : millis.stream().filter(m -> m != null && m >= 0).collect(Collectors.toList());
        long slowest = ok.stream().mapToLong(Long::longValue).max().orElse(0);
        return ok.size() + " page(s) warmed, " + failed + " failed, slowest " + slowest + " ms";
    }
}
