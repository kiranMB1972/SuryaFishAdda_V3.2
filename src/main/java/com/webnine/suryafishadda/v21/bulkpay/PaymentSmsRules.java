package com.webnine.suryafishadda.v21.bulkpay;

import java.math.BigDecimal;

/**
 * V2.1 SMS texts for payments (plain Java). Short, plain English (one SMS part, no Unicode cost).
 * Sent by {@link PaymentStatusService} through the existing SmsService (Twilio when set up, else only the log).
 */
public final class PaymentSmsRules {
    private PaymentSmsRules() {}

    private static String rs(BigDecimal a) { return a == null ? "0" : a.stripTrailingZeros().toPlainString(); }

    public static String success(String hotel, int token, BigDecimal amount, String how) {
        return hotel + ": payment Rs." + rs(amount) + " for token " + token + " received" + (how == null ? "" : " (" + how + ")") + ". Thank you!";
    }

    public static String failure(String hotel, int token, BigDecimal amount, String reason) {
        return hotel + ": payment Rs." + rs(amount) + " for token " + token + " NOT received"
                + (reason == null || reason.isBlank() ? "" : " (" + cut(reason, 60) + ")") + ". Please pay again or call the hotel.";
    }

    /** To the customer when a bulk order is booked: pay first. */
    public static String bulkBooked(String hotel, int token, int plates, BigDecimal amount) {
        return hotel + ": BULK order token " + token + " (" + plates + " plates), Rs." + rs(amount) + ". Please pay by UPI now - cooking starts after payment.";
    }

    /** To the hotel alert number: somebody paid the one-time Rs 1 check. */
    public static String testClaimed(String vpa, String ref) {
        return "UPI CHECK: Rs.1 paid to " + vpa + (ref == null || ref.isBlank() ? "" : " ref " + cut(ref, 30))
                + ". Check the bank, then Admin > UPI check > Rs 1 arrived.";
    }

    public static String testResult(String vpa, boolean ok) {
        return ok ? "UPI CHECK PASSED for " + vpa + ". Customers now see the full-amount QR."
                  : "UPI CHECK FAILED for " + vpa + ". QR stays at Rs.1 - fix the UPI ID in Admin.";
    }

    static String cut(String s, int max) { String t = s.replaceAll("[\\r\\n]+", " ").trim(); return t.length() <= max ? t : t.substring(0, max); }
}
