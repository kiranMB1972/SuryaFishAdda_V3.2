package com.webnine.suryafishadda.v30.radiodial;

import java.util.Locale;

/**
 * V4.1.3 pure rules: is an address a real audio stream the browser's audio element can play?
 * The owner's AIR list held one entry that was a WEB PAGE (onlineradiofm.in); the browser answers such an address with NotSupportedError.
 * No enums (plain Strings).
 */
public interface StreamRules {
    String AUDIO = "AUDIO", HLS = "HLS", PAGE = "PAGE", PLAYLIST = "PLAYLIST", UNKNOWN = "UNKNOWN";

    static String path(String url) {
        String u = url == null ? "" : url.strip().toLowerCase(Locale.ROOT);
        int cut = u.length();
        for (char c : new char[]{'?', '#'}) { int i = u.indexOf(c); if (i >= 0) cut = Math.min(cut, i); }
        return u.substring(0, cut);
    }

    /** What the server said (Content-Type) and what the address looks like. */
    static String verdict(String contentType, String url) {
        String ct = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        String p = path(url);
        if (ct.contains("text/html") || ct.contains("application/xhtml") || p.matches(".*\\.(html?|php|aspx?|jsp)$")) return PAGE;
        if (p.matches(".*\\.m3u8$") || ct.contains("vnd.apple.mpegurl")) return HLS;                  // V4.1.4: played by hls.js (AIR)
        if (ct.contains("mpegurl") || ct.contains("x-scpls") || p.matches(".*\\.(m3u|pls)$")) return PLAYLIST;
        if (ct.startsWith("audio/") || ct.contains("application/ogg") || ct.contains("octet-stream") && p.matches(".*\\.(mp3|aac|ogg|opus)$")) return AUDIO;
        return UNKNOWN;
    }

    /** Kept in the radio: a real stream, or when we cannot tell (server silent) - never a page or a playlist the audio element cannot play. */
    static boolean playable(String verdict) { return AUDIO.equals(verdict) || HLS.equals(verdict) || UNKNOWN.equals(verdict); }

    static String why(String verdict) {
        return PAGE.equals(verdict) ? "it is a web page, not a radio stream" : PLAYLIST.equals(verdict) ? "it is a playlist / HLS address, not a plain stream" : "not playable";
    }
}
