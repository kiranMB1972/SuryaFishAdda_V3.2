package com.webnine.suryafishadda.v6.voicepick;

import java.time.LocalTime;

/** V6.0 voice-pick - pure rules (no Spring): when the Home screen may listen for a spoken language name. */
public interface VoicePickRules {
    LocalTime RUSH_FROM = LocalTime.of(18, 0), RUSH_TO = LocalTime.of(22, 0);

    /** Listening is allowed between from and to (to is exclusive), and never during the 6-10 PM rush when restDuringRush is on. */
    static boolean listeningNow(LocalTime now, LocalTime from, LocalTime to, boolean restDuringRush) {
        if (now == null || from == null || to == null) return false;
        boolean inWindow = from.isBefore(to) ? !now.isBefore(from) && now.isBefore(to) : !now.isBefore(from) || now.isBefore(to);   // a window may cross midnight
        boolean rush = !now.isBefore(RUSH_FROM) && now.isBefore(RUSH_TO);
        return inWindow && !(restDuringRush && rush);
    }

    /** "06:00" -> 06:00; anything unreadable -> the fallback. */
    static LocalTime time(String s, LocalTime fallback) {
        try { return LocalTime.parse(s == null ? "" : s.strip()); } catch (RuntimeException e) { return fallback; }
    }

    /** 3..30 seconds; the lock that makes the FIRST clear language word win (a second voice behind is ignored). */
    static int lockSeconds(int s) { return Math.max(3, Math.min(30, s)); }
}
