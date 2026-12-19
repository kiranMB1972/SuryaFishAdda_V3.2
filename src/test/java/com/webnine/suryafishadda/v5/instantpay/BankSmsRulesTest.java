package com.webnine.suryafishadda.v5.instantpay;

import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class BankSmsRulesTest {
    static final String KEY = "123e4567-e89b-12d3-a456-426614174000";

    @Test void readsATypicalCreditSms() {
        var c = BankSmsRules.parse("Rs 1.00 credited to A/c XX1234 on 17-12-26 by UPI Ref No 634512345678 from rahul@okhdfc");
        assertTrue(c.credited()); assertEquals(new BigDecimal("1.00"), c.amount()); assertEquals("634512345678", c.ref()); assertEquals("rahul@okhdfc", c.payer());
        assertTrue(BankSmsRules.isOneRupee(c));
    }
    @Test void otherFormsAndAmounts() {
        assertTrue(BankSmsRules.isOneRupee(BankSmsRules.parse("INR 1.00 received in your account. UPI/CR/634512345678/RAHUL")));
        assertTrue(BankSmsRules.isOneRupee(BankSmsRules.parse("Your a/c is credited by Rs.1 on 17-Dec")));
        assertFalse(BankSmsRules.isOneRupee(BankSmsRules.parse("Rs 250.00 credited to A/c XX1234")));
        assertEquals(new BigDecimal("1250.50"), BankSmsRules.parse("Rs 1,250.50 credited").amount());
    }
    @Test void debitsOtpsAndGarbageAreNotCredits() {
        assertFalse(BankSmsRules.parse("Rs 1.00 debited from A/c XX1234 UPI Ref 634512345678").credited());
        assertFalse(BankSmsRules.parse("Your OTP is 123456. Rs 1 will be credited").credited());
        assertFalse(BankSmsRules.parse(null).credited()); assertFalse(BankSmsRules.parse("").credited()); assertFalse(BankSmsRules.parse("hello").credited());
    }
    @Test void customerReferenceMustLookLikeAUpiReference() {
        assertEquals("634512345678", BankSmsRules.cleanRef("6345 1234 5678")); assertEquals("", BankSmsRules.cleanRef("12345")); assertEquals("", BankSmsRules.cleanRef(null));
    }
    @Test void sameReferenceIsASurePairEvenWithManyWaiting() {
        var credits = List.of(new BankSmsRules.Held("634512345678", 1000), new BankSmsRules.Held("111111111111", 1000));
        var claims = List.of(new BankSmsRules.Claim("a", 1, "", 900), new BankSmsRules.Claim("b", 2, "634512345678", 950), new BankSmsRules.Claim("c", 3, "", 960));
        var pairs = BankSmsRules.pair(credits, claims, 2000);
        assertEquals(1, pairs.size()); assertEquals("b", pairs.get(0).claim().key()); assertEquals("reference", pairs.get(0).how());
    }
    @Test void oneCreditAndOneClaimPairWithoutReference() {
        var pairs = BankSmsRules.pair(List.of(new BankSmsRules.Held("", 1000)), List.of(new BankSmsRules.Claim("a", 1, "", 900)), 2000);
        assertEquals(1, pairs.size()); assertEquals("only one waiting", pairs.get(0).how());
    }
    @Test void twoAtOnceAreNeverGuessed() {
        assertTrue(BankSmsRules.pair(List.of(new BankSmsRules.Held("", 1000)), List.of(new BankSmsRules.Claim("a", 1, "", 900), new BankSmsRules.Claim("b", 2, "", 950)), 2000).isEmpty());
        assertTrue(BankSmsRules.pair(List.of(new BankSmsRules.Held("", 1000), new BankSmsRules.Held("", 1100)), List.of(new BankSmsRules.Claim("a", 1, "", 900)), 2000).isEmpty());
    }
    @Test void differentReferencesAreNotTheSamePayment() {
        assertTrue(BankSmsRules.pair(List.of(new BankSmsRules.Held("111111111111", 1000)), List.of(new BankSmsRules.Claim("a", 1, "222222222222", 900)), 2000).isEmpty());
    }
    @Test void oldPairsAreNotMatched() {
        long late = 1000 + BankSmsRules.WINDOW_MS + 1;
        assertTrue(BankSmsRules.pair(List.of(new BankSmsRules.Held("", 1000)), List.of(new BankSmsRules.Claim("a", 1, "", 1000)), late).isEmpty());
    }
    @Test void approveLinkIsSignedPerOwnerAndTamperProof() {
        String t = BankSmsRules.sign("s3cret", KEY, "P");
        assertArrayEquals(new String[]{KEY, "P"}, BankSmsRules.verify("s3cret", t));
        assertNull(BankSmsRules.verify("other", t));
        assertNull(BankSmsRules.verify("s3cret", t.replace(".P.", ".S.")));
        assertNull(BankSmsRules.verify("s3cret", "junk")); assertNull(BankSmsRules.verify("s3cret", null)); assertNull(BankSmsRules.verify("s3cret", KEY + ".P."));
    }
    @Test void ownerPageShowsButtonsOnlyWhileWaiting() {
        assertTrue(BankSmsRules.page("Hotel", 7, "CLAIMED", "/x").contains("/x/yes"));
        assertFalse(BankSmsRules.page("Hotel", 7, "CONFIRMED", "/x").contains("/x/yes"));
        assertTrue(BankSmsRules.page("Hotel", 7, "CONFIRMED", "/x").contains("already"));
    }
}
