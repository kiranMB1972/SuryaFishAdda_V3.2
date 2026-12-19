package com.webnine.suryafishadda.v5.instantpay;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V5.0 - pure rules of the Rs 1 instant check (no Spring, no database, no strings-as-enums).
 * The owner's phone forwards the bank's "credited" SMS; this reads it, pairs a Rs 1 credit with a waiting customer claim, and signs the
 * one-tap approve links sent to the owners.
 */
public final class BankSmsRules {
    private BankSmsRules() {}

    /** A parsed bank SMS. credited=false for a debit / OTP / anything else. */
    public record Credit(boolean credited, BigDecimal amount, String ref, String payer) {}
    /** A customer's waiting Rs 1 claim. ref = what the customer typed ("" if nothing). */
    public record Claim(String key, int tokenNo, String ref, long claimedAtMs) {}
    /** A Rs 1 credit that has been seen and not used yet. */
    public record Held(String ref, long atMs) {}
    public record Pair(Claim claim, Held credit, String how) {}

    public static final long WINDOW_MS = 15 * 60 * 1000L;          // a credit and a claim this close together may belong to each other

    private static final Pattern AMOUNT = Pattern.compile("(?:rs\\.?|inr|\\u20B9)\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern REF = Pattern.compile("(?<![0-9])([0-9]{12})(?![0-9])");
    private static final Pattern VPA = Pattern.compile("([A-Za-z0-9._\\-]{2,40}@[A-Za-z]{2,20})");
    private static final Pattern DEBIT = Pattern.compile("\\b(debited|debit|withdrawn|sent to|paid to|purchase|otp)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern CREDIT = Pattern.compile("\\b(credited|received|deposited|credit)\\b|\\bcr\\b", Pattern.CASE_INSENSITIVE);

    /** Reads a bank SMS. Never throws. */
    public static Credit parse(String text) {
        try {
            if (text == null || text.isBlank()) return new Credit(false, null, "", "");
            String t = text.length() > 600 ? text.substring(0, 600) : text;
            boolean credited = CREDIT.matcher(t).find() && !DEBIT.matcher(t).find();
            Matcher a = AMOUNT.matcher(t);
            BigDecimal amount = a.find() ? new BigDecimal(a.group(1).replace(",", "")).setScale(2, java.math.RoundingMode.HALF_UP) : null;
            Matcher r = REF.matcher(t);
            String ref = r.find() ? r.group(1) : "";
            Matcher v = VPA.matcher(t);
            return new Credit(credited && amount != null, amount, ref, v.find() ? v.group(1) : "");
        } catch (RuntimeException e) {
            return new Credit(false, null, "", "");
        }
    }

    public static boolean isOneRupee(Credit c) { return c != null && c.credited() && c.amount() != null && c.amount().compareTo(new BigDecimal("1.00")) == 0; }

    /** The reference a customer typed, only when it looks like a UPI reference (12 digits). */
    public static String cleanRef(String s) {
        if (s == null) return "";
        String d = s.replaceAll("[^0-9]", "");
        return d.length() == 12 ? d : "";
    }

    /**
     * Pairs credits with claims: 1) the same 12-digit reference = a sure pair; 2) otherwise ONLY when exactly one unpaired credit and exactly one
     * unpaired claim are inside the window (two customers at once cannot be told apart - those go to the owners' approve link).
     */
    public static List<Pair> pair(List<Held> credits, List<Claim> claims, long nowMs) {
        List<Pair> out = new ArrayList<>();
        Set<Claim> doneClaims = new HashSet<>();
        Set<Held> doneCredits = new HashSet<>();
        for (Claim c : claims) {
            if (c.ref().isEmpty()) continue;
            credits.stream().filter(h -> !doneCredits.contains(h) && c.ref().equals(h.ref())).findFirst().ifPresent(h -> { out.add(new Pair(c, h, "reference")); doneClaims.add(c); doneCredits.add(h); });
        }
        List<Held> freeCredits = credits.stream().filter(h -> !doneCredits.contains(h) && nowMs - h.atMs() <= WINDOW_MS).toList();
        List<Claim> freeClaims = claims.stream().filter(c -> !doneClaims.contains(c) && nowMs - c.claimedAtMs() <= WINDOW_MS).toList();
        if (freeCredits.size() == 1 && freeClaims.size() == 1) {
            Held h = freeCredits.get(0); Claim c = freeClaims.get(0);
            boolean refClash = !c.ref().isEmpty() && !h.ref().isEmpty() && !c.ref().equals(h.ref());      // both carry a reference and they differ: not the same payment
            if (!refClash) out.add(new Pair(c, h, "only one waiting"));
        }
        return out;
    }

    // ---- the owners' one-tap approve link -------------------------------------------------------------------------------------------------

    /** key.owner.signature (signature = first 16 hex of HMAC-SHA256(secret, key.owner)). owner = "P" or "S". */
    public static String sign(String secret, String key, String owner) { return key + "." + owner + "." + mac(secret, key + "." + owner); }

    /** [key, owner] when the signature is right, otherwise null. Constant-time comparison. */
    public static String[] verify(String secret, String token) {
        if (token == null) return null;
        String[] p = token.split("\\.");
        if (p.length != 3 || p[0].length() != 36 || p[1].length() > 3) return null;
        boolean ok = MessageDigest.isEqual(mac(secret, p[0] + "." + p[1]).getBytes(StandardCharsets.UTF_8), p[2].getBytes(StandardCharsets.UTF_8));
        return ok ? new String[]{p[0], p[1]} : null;
    }

    private static String mac(String secret, String data) {
        try {
            Mac m = Mac.getInstance("HmacSHA256");
            m.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] h = m.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 8; i++) sb.append(String.format("%02x", h[i]));
            return sb.toString();
        } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    public static String ownerSms(String hotel, int token, String url) {
        return hotel + ": Rs 1 test, token " + token + ". Received? Tap: " + url;
    }

    /** The page the owner sees (server-made, numbers only - nothing a customer typed is put in it). */
    public static String page(String hotel, int token, String state, String actionBase) {
        String body = "CLAIMED".equals(state)
                ? "<p>Token <b>" + token + "</b> says Rs 1 was paid.</p><form method='post' action='" + actionBase + "/yes'><button class='y'>Rs 1 received</button></form>"
                  + "<form method='post' action='" + actionBase + "/no'><button class='n'>Not received</button></form>"
                : "<p>Token <b>" + token + "</b>: " + ("CONFIRMED".equals(state) ? "Rs 1 is already confirmed." : "nothing is waiting now.") + "</p>";
        return "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>" + hotel
                + "</title><style>body{font-family:sans-serif;text-align:center;padding:28px;background:#1d0a3a;color:#fff}button{font-size:1.3rem;padding:16px 28px;margin:10px;border:0;border-radius:12px}.y{background:#4be39a}.n{background:#ffb4b4}</style></head><body><h2>"
                + hotel + "</h2>" + body + "</body></html>";
    }
}
