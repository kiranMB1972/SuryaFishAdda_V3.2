package com.webnine.suryafishadda.v4.mobileedge;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * V4 (Dec 15 2026) - the "open on a phone in Microsoft Edge" policy. Pure rules, no Spring, so the JUnit test needs nothing.
 * Modes (plain strings, no enum - house style):
 *   strict = a phone outside Edge sees only the "Open in Microsoft Edge" button (owner's choice for V4)
 *   prefer = the same button plus "Continue in this browser"
 *   off    = the V3.2 behaviour (no screen)
 */
public interface MobileEdgeRules {
    List<String> MODES = List.of("strict", "prefer", "off");
    String DEFAULT_MODE = "strict";

    /** Any value from the properties / Render environment becomes one of the three modes (unknown or empty = strict). */
    static String mode(String configured) {
        return Optional.ofNullable(configured)
                .map(s -> s.trim().toLowerCase(Locale.ROOT))
                .filter(MODES::contains)
                .orElse(DEFAULT_MODE);
    }

    /** Edge on every device: "Edg/" (PC), "EdgA/" (Android), "EdgiOS/" (iPhone), old "Edge/". */
    static boolean isEdge(String userAgent) {
        return Optional.ofNullable(userAgent)
                .map(ua -> List.of("Edg/", "Edge/", "EdgA/", "EdgiOS/").stream().anyMatch(ua::contains))
                .orElse(false);
    }

    /** A phone or tablet by its user agent. */
    static boolean isPhone(String userAgent) {
        return Optional.ofNullable(userAgent)
                .map(ua -> List.of("Android", "iPhone", "iPad", "iPod", "Mobile").stream().anyMatch(ua::contains))
                .orElse(false);
    }

    /** Would this visitor be shown the Open-in-Edge screen? (logged so the admin sees how many phones come from Chrome / WhatsApp) */
    static boolean gated(String userAgent, String configured) {
        return !"off".equals(mode(configured)) && isPhone(userAgent) && !isEdge(userAgent);
    }

    /** V4.1: what came in, for the log and the admin: "phone + Edge", "phone + other browser", "PC + Edge", "PC + other browser". */
    static String describe(String userAgent) {
        return (isPhone(userAgent) ? "phone" : "PC") + " + " + (isEdge(userAgent) ? "Edge" : "other browser");
    }
}
