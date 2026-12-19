package com.webnine.suryafishadda.v7.gamedirector;

import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/**
 * V7.0 game director - pure rules (no Spring, no AI model): how HOT a hell fury game runs for this player.
 * A beginner gets a gentler road (fewer lane-cutters, lower top speed); a player who keeps scoring big gets the full fury.
 * Input = the player's last scores in that game (kept in their own browser, nothing stored on the server).
 */
public interface GameDirectorRules {
    double MIN = 0.6, MAX = 1.6;
    List<String> LABELS = List.of("Warm", "Hot", "Blazing", "Inferno");

    /** 0.6 .. 1.6. No history = 1.0. The average of the last three scores sets the level; a very short last game eases it a little. */
    static double fury(List<Integer> scores) {
        List<Integer> s = scores == null ? List.of() : scores.stream().filter(Objects::nonNull).filter(x -> x >= 0).toList();
        if (s.isEmpty()) return 1.0;
        double avg = s.stream().skip(Math.max(0, s.size() - 3)).mapToInt(Integer::intValue).average().orElse(0);
        double f = avg < 300 ? 0.75 : avg < 800 ? 1.0 : avg < 1500 ? 1.25 : 1.5;
        if (s.get(s.size() - 1) < 120) f -= 0.1;                                     // crashed out fast last time: a breath of mercy
        return Math.round(Math.max(MIN, Math.min(MAX, f)) * 100) / 100.0;
    }

    static String label(double fury) { return fury < 0.9 ? LABELS.get(0) : fury < 1.15 ? LABELS.get(1) : fury < 1.4 ? LABELS.get(2) : LABELS.get(3); }

    /** "120,340,x,900" -> [120, 340, 900] (junk ignored, at most the last 10). */
    static List<Integer> parse(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        List<Integer> all = Arrays.stream(csv.split(",")).map(String::strip).filter(t -> t.matches("\\d{1,7}")).map(Integer::valueOf).toList();
        return all.subList(Math.max(0, all.size() - 10), all.size());
    }
}
