package com.webnine.suryafishadda.v4.retest;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * V4.0 - the Rs 1 UPI test. Pure rules, no Spring (house style: no enums, plain Strings, static interface methods).
 * A customer may first pay Re 1 by the QR code to prove the QR works. The hotel confirms the Rs 1 in Hotel admin; that Rs 1 is then
 * subtracted from the bill so the books stay clean: bill = Rs 1 (test) + net amount (scanned later).
 */
public interface RetestRules {
    String NONE = "NONE", CLAIMED = "CLAIMED", CONFIRMED = "CONFIRMED";
    List<String> STATES = List.of(NONE, CLAIMED, CONFIRMED);
    BigDecimal ONE = new BigDecimal("1.00");

    /** Only a bill above Rs 1 can have a Rs 1 test (the net amount must stay above zero). */
    static boolean eligible(BigDecimal grandTotal) {
        return grandTotal != null && grandTotal.compareTo(ONE) > 0;
    }

    /** Unknown / empty state means NONE. */
    static String state(String s) {
        return Optional.ofNullable(s).map(String::trim).map(x -> x.toUpperCase(java.util.Locale.ROOT)).filter(STATES::contains).orElse(NONE);
    }

    /** The amount still to be paid: the bill minus Rs 1 only once the hotel CONFIRMED the Rs 1. */
    static BigDecimal net(BigDecimal grandTotal, String state) {
        if (grandTotal == null) return BigDecimal.ZERO.setScale(2);
        BigDecimal g = grandTotal.setScale(2, java.math.RoundingMode.HALF_UP);
        return CONFIRMED.equals(state(state)) && eligible(g) ? g.subtract(ONE) : g;
    }

    /** What the customer's reference may look like: letters and digits only, at most 40 (a UPI reference / UTR). */
    static String cleanRef(String ref) {
        return Optional.ofNullable(ref).map(r -> r.replaceAll("[^A-Za-z0-9]", "")).map(r -> r.length() > 40 ? r.substring(0, 40) : r).orElse("");
    }

    /** Allowed moves: NONE -> CLAIMED (customer), CLAIMED -> CONFIRMED / NONE (hotel), CONFIRMED stays. */
    static boolean canMove(String from, String to) {
        String f = state(from), t = state(to);
        return (NONE.equals(f) && CLAIMED.equals(t)) || (CLAIMED.equals(f) && (CONFIRMED.equals(t) || NONE.equals(t)));
    }

    /** SMS to the customer once the hotel confirmed the Rs 1. */
    static String confirmedSms(String hotel, int token, BigDecimal net) {
        return hotel + ": Rs 1 received for token " + token + ". Please pay the net amount Rs " + net.toPlainString() + " by UPI.";
    }

    /** SMS to the customer when the hotel did not see the Rs 1. */
    static String notReceivedSms(String hotel, int token) {
        return hotel + ": we did not receive the Rs 1 for token " + token + ". Please check the UPI app and try again, or call the hotel.";
    }
}
