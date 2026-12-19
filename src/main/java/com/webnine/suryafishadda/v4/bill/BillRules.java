package com.webnine.suryafishadda.v4.bill;

/** V4.0 pure rules for the bill link. */
public interface BillRules {
    /** The public address with no trailing slash; blank when not https/http (nothing useful to send). */
    static String cleanBase(String url) {
        String u = url == null ? "" : url.trim().replaceAll("/+$", "");
        return u.matches("(?i)https?://[^\\s/]+.*") ? u : "";
    }

    static String billUrl(String base, String key) { return base + "/api/v4/bill/" + key; }

    static String billSms(String hotel, int token, String base, String key) {
        return hotel + ": token " + token + " paid, thank you. Your bill: " + billUrl(base, key);
    }
}
