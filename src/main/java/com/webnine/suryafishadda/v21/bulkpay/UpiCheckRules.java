package com.webnine.suryafishadda.v21.bulkpay;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/**
 * V2.1 one-time "Rs 1 UPI check" + UPI QR rules (plain Java).
 * <p>
 * A UPI QR code needs a UPI ID (VPA, like {@code 8217740188@upi}); a bare mobile number cannot be put in a QR. So:
 * <ol>
 *   <li>The UPI ID is the admin's own (Admin > UPI check), else the one in secrets.properties, else a first guess
 *       {@code <10 digits>@upi} (the BHIM UPI ID of that mobile number) - marked as a guess on screen.</li>
 *   <li>Until the hotel confirms that Rs 1 really reached the bank for THAT UPI ID, every UPI QR asks for Rs 1 only.</li>
 *   <li>After the confirmation, the QR carries the real bill amount. A new UPI ID (the client's own) starts the check again.</li>
 * </ol>
 * The UPI app shows the receiver's bank name before paying - the person paying Rs 1 sees at once whose account it is.
 */
public final class UpiCheckRules {
    public static final BigDecimal TEST_AMOUNT = new BigDecimal("1.00");
    private static final Pattern VPA = Pattern.compile("^[A-Za-z0-9._-]{1,128}@[A-Za-z][A-Za-z0-9.]{1,63}$");

    private UpiCheckRules() {}

    /** Where the UPI ID came from - shown to the admin. */
    public enum Source { ADMIN, SECRETS, GUESS, NONE }

    public record Effective(String vpa, Source source) {}

    public static boolean validVpa(String s) { return s != null && VPA.matcher(s.trim()).matches(); }

    /** 10 digits of an Indian mobile (+91 / 91 / 0 removed), or null. */
    public static String digits(String mobile) {
        if (mobile == null) return null;
        String d = mobile.replaceAll("[^0-9]", "");
        if (d.length() == 12 && d.startsWith("91")) d = d.substring(2);
        else if (d.length() == 11 && d.startsWith("0")) d = d.substring(1);
        return d.length() == 10 ? d : null;
    }

    /**
     * The UPI ID to use: admin's > secrets file > the BHIM guess (digits@upi).
     * The guess is allowed only for the developer's TEST payee ({@code allowGuess}); a real partner without a known UPI ID gets no QR
     * (the mobile number is shown instead) - a guessed ID must never send a customer's money to a stranger.
     */
    public static Effective effective(String adminVpa, String configuredVpa, String mobile, boolean allowGuess) {
        if (validVpa(adminVpa)) return new Effective(adminVpa.trim(), Source.ADMIN);
        if (validVpa(configuredVpa)) return new Effective(configuredVpa.trim(), Source.SECRETS);
        String d = digits(mobile);
        return (d == null || !allowGuess) ? new Effective(null, Source.NONE) : new Effective(d + "@upi", Source.GUESS);
    }

    /** True only when Rs 1 was confirmed for exactly this UPI ID. */
    public static boolean verified(String currentVpa, String verifiedVpa) {
        return currentVpa != null && verifiedVpa != null && currentVpa.trim().equalsIgnoreCase(verifiedVpa.trim());
    }

    /** What the QR asks for: Rs 1 until verified, then the full bill. */
    public static BigDecimal amountToAsk(boolean verified, BigDecimal bill) {
        if (!verified) return TEST_AMOUNT;
        return bill == null ? BigDecimal.ZERO : bill.setScale(2, RoundingMode.HALF_UP);
    }

    /** The standard UPI deep link (the same text goes inside the QR code). */
    public static String upiLink(String vpa, String payeeName, BigDecimal amount, String note) {
        StringBuilder s = new StringBuilder("upi://pay?pa=").append(enc(vpa)).append("&pn=").append(enc(payeeName));
        if (amount != null && amount.signum() > 0) s.append("&am=").append(amount.setScale(2, RoundingMode.HALF_UP).toPlainString());
        s.append("&cu=INR");
        if (note != null && !note.isBlank()) s.append("&tn=").append(enc(note));
        return s.toString();
    }

    private static String enc(String s) { return URLEncoder.encode(s == null ? "" : s, StandardCharsets.UTF_8).replace("+", "%20"); }
}
