package com.webnine.suryafishadda.v41.dispatch;

import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** V4.1 pure rules of the guaranteed dispatcher. No Spring, no enums (plain Strings, static interface methods). */
public interface DispatchRules {
    String QUEUED = "QUEUED", RETRY = "RETRY", SENT = "SENT", FAILED = "FAILED";
    String PHONE = "PHONE", EMAIL = "EMAIL";
    List<Duration> BACKOFF = List.of(Duration.ofSeconds(5), Duration.ofSeconds(15), Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15), Duration.ofHours(1));
    int MAX_ATTEMPTS = BACKOFF.size() + 1;

    /** Seconds to wait after attempt number n (1-based) failed; empty when the row must go to FAILED. */
    static Optional<Duration> waitAfter(int attempts) {
        return attempts >= 1 && attempts <= BACKOFF.size() ? Optional.of(BACKOFF.get(attempts - 1)) : Optional.empty();
    }

    /** Ten-digit Indian mobile from any common spelling (+91, 91, 0 prefix, spaces, dashes); empty when it is not one. */
    static Optional<String> indianTen(String raw) {
        String d = raw == null ? "" : raw.replaceAll("\\D", "");
        if (d.length() == 12 && d.startsWith("91")) d = d.substring(2);
        else if (d.length() == 11 && d.startsWith("0")) d = d.substring(1);
        return d.matches("[6-9]\\d{9}") ? Optional.of(d) : Optional.empty();
    }

    /** International digits for WhatsApp / MSG91: "91XXXXXXXXXX" for Indian numbers, otherwise the digits as given. */
    static String international(String raw) {
        return indianTen(raw).map(t -> "91" + t).orElse(raw == null ? "" : raw.replaceAll("\\D", ""));
    }

    static boolean looksLikeEmail(String e) { return e != null && e.trim().matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+"); }

    /** Channel names from "a, b ,c" keeping order, no blanks, no duplicates. */
    static List<String> order(String csv) {
        return Stream.of(csv == null ? new String[0] : csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
    }

    /** SMS text kept short: one SMS segment is 160 characters; longer text is cut with "..." (never mid-word beyond 160). */
    static String clip(String text) {
        String t = text == null ? "" : text.strip();
        return t.length() <= 160 ? t : t.substring(0, 157).stripTrailing() + "...";
    }

    /** Advice text for the admin: a channel with this many failures in a row should be moved down / checked. */
    static boolean channelLooksDown(int failuresInARow) { return failuresInARow >= 3; }

    /** V5.1: a channel with an end date ("yyyy-MM-dd", the last active day). Blank or unreadable = no limit. */
    static boolean activeUntil(String until, java.time.LocalDate today) {
        if (until == null || until.isBlank()) return true;
        try { return !today.isAfter(java.time.LocalDate.parse(until.strip())); } catch (java.time.format.DateTimeParseException e) { return true; }
    }
}
