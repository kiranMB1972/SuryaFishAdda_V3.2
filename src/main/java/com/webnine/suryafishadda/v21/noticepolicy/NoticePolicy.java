package com.webnine.suryafishadda.v21.noticepolicy;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * V2.1 notice policy (plain Java, no Spring): the rules for the top-right message / warning / error panels.
 * Every loop and condition here is a Java Stream (house rule: "use Java Streams for any looping / conditional setting").
 * <ul>
 *   <li>each kind has a normal life; a bad table value (too short / too long / missing kind) is clamped or replaced by its default;</li>
 *   <li>{@code ceilingMs}: nothing that is not sticky may stay longer than this - the watchdog drops it (zombie killer);</li>
 *   <li>{@code sameTextMs}: the very same text within this time is not shown or spoken again;</li>
 *   <li>{@code maxShown}: panels on screen at once.</li>
 * </ul>
 * The browser (features/notice-policy/policy.js) applies exactly these numbers.
 */
public final class NoticePolicy {
    /** One row of the life table. */
    public record KindLife(String kind, int maxLifeMs) {}

    /** What the browser receives. */
    public record Settings(Map<String, Integer> maxLifeMs, int ceilingMs, int sameTextMs, int maxShown) {}

    public static final List<KindLife> DEFAULT_LIVES = List.of(new KindLife("info", 6000), new KindLife("warn", 9000), new KindLife("error", 12000));
    public static final int MIN_LIFE = 1000, MAX_LIFE = 60000;

    private NoticePolicy() {}

    static int clamp(int v, int lo, int hi) { return Math.max(lo, Math.min(hi, v)); }

    /**
     * Builds the settings. {@code lives} are the wanted lives (e.g. from the admin / properties); a kind that is missing keeps its
     * default, a repeated kind keeps the LAST value, every value is clamped to 1 - 60 s and never above the ceiling.
     */
    public static Settings settings(List<KindLife> lives, int ceilingMs, int sameTextMs, int maxShown) {
        int ceiling = clamp(ceilingMs, 5000, 120000);
        Map<String, Integer> wanted = (lives == null ? List.<KindLife>of() : lives).stream()
                .filter(l -> l != null && l.kind() != null)
                .collect(Collectors.toMap(KindLife::kind, KindLife::maxLifeMs, (first, last) -> last, LinkedHashMap::new));
        Map<String, Integer> life = DEFAULT_LIVES.stream()
                .collect(Collectors.toMap(KindLife::kind, d -> Math.min(ceiling, clamp(wanted.getOrDefault(d.kind(), d.maxLifeMs()), MIN_LIFE, MAX_LIFE)),
                        (a, b) -> b, LinkedHashMap::new));
        return new Settings(life, ceiling, clamp(sameTextMs, 0, 10000), clamp(maxShown, 1, 8));
    }

    /** The normal settings of the app. */
    public static Settings defaults() { return settings(DEFAULT_LIVES, 30000, 1500, 4); }

    /** True when a notice of this age (ms) must be dropped by the watchdog. */
    public static boolean overdue(Settings s, long ageMs, boolean sticky) { return !sticky && ageMs > s.ceilingMs(); }

    /** The panels to keep when more than {@code maxShown} are on screen: the newest ones (ids oldest first). */
    public static List<Integer> keep(Settings s, List<Integer> idsOldestFirst) {
        long drop = Math.max(0, idsOldestFirst.size() - s.maxShown());
        return idsOldestFirst.stream().skip(drop).collect(Collectors.toList());
    }
}
