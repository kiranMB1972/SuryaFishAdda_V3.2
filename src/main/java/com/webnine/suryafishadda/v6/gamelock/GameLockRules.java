package com.webnine.suryafishadda.v6.gamelock;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * V6.0 (owner, Dec 18 2026: "Games must be accessible only through 8093 - no means to copy / clone them to play separately").
 * Pure rules: the 3D game engine file is handed out ONLY to a page of this app that asked for a short-lived game ticket first
 * (an HttpOnly, SameSite=Strict cookie, signed with a key that lives only in this server's memory). Pasting the file's address in a
 * browser, linking it from another site or downloading it with a tool gets "403". Honest limit: what a browser has shown can always be
 * saved by an expert - this stops copying the address, hot-linking and casual cloning, not a determined reverse-engineer.
 */
public interface GameLockRules {
    String COOKIE = "fa_game";
    long TICKET_MS = 30 * 60_000L;

    /** The games' engine file, under its neutral V6.0 name /assets/sfa-play-<hash>.js (+ the old-browser sfa-play-legacy-<hash>.js);
     *  the old name engine3d-* stays locked too, in case an old build is still in the folder. */
    static boolean isEngineAsset(String path) {
        if (path == null) return false;
        if (path.startsWith("/assets/sfa-play-kit/")) return true;          // V7.0: the game kit - 3D models (.glb) and sounds (.ogg), any file type
        return (path.startsWith("/assets/sfa-play-") || path.startsWith("/assets/engine3d-")) && path.endsWith(".js");
    }

    /** "expiry.signature" */
    static String sign(byte[] key, long expiresAt) { return expiresAt + "." + mac(key, Long.toString(expiresAt)); }

    static boolean valid(byte[] key, String ticket, long now) {
        if (ticket == null) return false;
        int dot = ticket.indexOf('.');
        if (dot <= 0) return false;
        long exp;
        try { exp = Long.parseLong(ticket.substring(0, dot)); } catch (NumberFormatException e) { return false; }
        if (exp < now || exp > now + TICKET_MS + 60_000) return false;
        return MessageDigest.isEqual(mac(key, Long.toString(exp)).getBytes(StandardCharsets.US_ASCII), ticket.substring(dot + 1).getBytes(StandardCharsets.US_ASCII));
    }

    /** The ticket is only given to a page of THIS server: the browser's Origin (or Referer) must name the same host the request came to. */
    static boolean sameSite(String host, String origin, String referer) {
        if (host == null || host.isBlank()) return false;
        String src = origin != null && !origin.isBlank() ? origin : referer;
        if (src == null) return false;
        String h = src.replaceFirst("^https?://", "");
        int slash = h.indexOf('/');
        if (slash >= 0) h = h.substring(0, slash);
        return h.equalsIgnoreCase(host.strip());
    }

    private static String mac(byte[] key, String data) {
        try {
            Mac m = Mac.getInstance("HmacSHA256");
            m.init(new SecretKeySpec(key, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(m.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    /** V7.0 (owner, Dec 18 2026: "your games must not be available on the internet"): is this request from the hotel PC or its own
     *  Wi-Fi? Every address on the way (the browser's and any proxy's X-Forwarded-For) must be loopback or a private LAN address.
     *  On Render (internet) the customer's public address is in X-Forwarded-For, so the games stay closed there. */
    static boolean localNetwork(String remoteAddr, String forwardedFor) {
        java.util.List<String> all = new java.util.ArrayList<>();
        if (remoteAddr != null) all.add(remoteAddr.strip());
        if (forwardedFor != null) java.util.Arrays.stream(forwardedFor.split(",")).map(String::strip).filter(x -> !x.isEmpty()).forEach(all::add);
        return !all.isEmpty() && all.stream().allMatch(GameLockRules::privateAddress);
    }

    static boolean privateAddress(String a) {
        String x = a.toLowerCase().replaceFirst("^::ffff:", "");
        if (x.equals("::1") || x.equals("0:0:0:0:0:0:0:1") || x.startsWith("127.") || x.startsWith("10.") || x.startsWith("192.168.") || x.startsWith("169.254.")) return true;
        if (x.startsWith("fe80:") || x.startsWith("fc") || x.startsWith("fd")) return true;
        if (x.startsWith("172.")) { String[] p = x.split("\\."); try { int b = Integer.parseInt(p[1]); return b >= 16 && b <= 31; } catch (RuntimeException e) { return false; } }
        return false;
    }
}
