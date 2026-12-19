package com.webnine.suryafishadda.v21.bulkpay;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** V2.1 bulk orders, Rs 1 UPI check and payment SMS texts. */
class BulkPayRulesTest {

    // ---------------- bulk ----------------
    @Test void tenPlatesIsNormalElevenIsBulk() {
        assertFalse(BulkRules.isBulk(10));
        assertTrue(BulkRules.isBulk(11));
        assertEquals(11, BulkRules.BULK_FROM);
    }

    @Test void totalCountsAllDishes() {
        assertEquals(12, BulkRules.totalQty(Map.of("FISH_FRY", 6, "FISH_CURRY", 6)));
        assertTrue(BulkRules.isBulk(BulkRules.totalQty(Map.of("FISH_FRY", 6, "FISH_CURRY", 6))));
        assertEquals(3, BulkRules.totalQty(List.of(1, 2, -4)));
        assertEquals(0, BulkRules.totalQty((Map<String, Integer>) null));
    }

    @Test void bulkBoxKeepsSaneNumbers() {
        assertEquals(11, BulkRules.clampBulk(3));
        assertEquals(75, BulkRules.clampBulk(75));
        assertEquals(500, BulkRules.clampBulk(99999));
        assertTrue(BulkRules.qtyAllowed(500));
        assertFalse(BulkRules.qtyAllowed(501));
        assertFalse(BulkRules.qtyAllowed(0));
    }

    // ---------------- UPI check ----------------
    @Test void vpaShape() {
        assertTrue(UpiCheckRules.validVpa("8217740188@upi"));
        assertTrue(UpiCheckRules.validVpa("surya.fish-adda_1@okaxis"));
        assertFalse(UpiCheckRules.validVpa("8217740188"));
        assertFalse(UpiCheckRules.validVpa("a@1bank"));
        assertFalse(UpiCheckRules.validVpa(null));
    }

    @Test void adminBeatsSecretsBeatsGuess() {
        assertEquals(UpiCheckRules.Source.ADMIN, UpiCheckRules.effective("me@ybl", "x@okaxis", "+918217740188", true).source());
        assertEquals("x@okaxis", UpiCheckRules.effective("", "x@okaxis", "+918217740188", true).vpa());
        UpiCheckRules.Effective g = UpiCheckRules.effective(null, null, "+91 82177 40188", true);
        assertEquals("8217740188@upi", g.vpa());
        assertEquals(UpiCheckRules.Source.GUESS, g.source());
        assertEquals(UpiCheckRules.Source.NONE, UpiCheckRules.effective(null, null, "123", true).source());
    }

    @Test void aRealPartnerIsNeverGivenAGuessedUpiId() {
        assertEquals(UpiCheckRules.Source.NONE, UpiCheckRules.effective(null, null, "+919845674576", false).source());
        assertNull(UpiCheckRules.effective(null, null, "+919845674576", false).vpa());
        assertEquals("p@ybl", UpiCheckRules.effective(null, "p@ybl", "+919845674576", false).vpa());
    }

    @Test void unpaidBulkOrderCannotBeCookedOrServed() {
        assertTrue(BulkRules.blocksStatus(11, false, "PREPARING"));
        assertTrue(BulkRules.blocksStatus(50, false, "DELIVERED"));
        assertFalse(BulkRules.blocksStatus(11, false, "CANCELLED"));
        assertFalse(BulkRules.blocksStatus(11, true, "PREPARING"));      // paid
        assertFalse(BulkRules.blocksStatus(10, false, "PREPARING"));     // not bulk
        assertFalse(BulkRules.blocksStatus(11, false, null));
    }

    @Test void rupeeOneUntilVerifiedThenTheFullBill() {
        BigDecimal bill = new BigDecimal("6030");
        assertEquals(new BigDecimal("1.00"), UpiCheckRules.amountToAsk(false, bill));
        assertEquals(new BigDecimal("6030.00"), UpiCheckRules.amountToAsk(true, bill));
    }

    @Test void aNewUpiIdMustBeCheckedAgain() {
        assertTrue(UpiCheckRules.verified("8217740188@upi", "8217740188@UPI"));
        assertFalse(UpiCheckRules.verified("9845674576@ybl", "8217740188@upi"));
        assertFalse(UpiCheckRules.verified("8217740188@upi", null));
    }

    @Test void upiLinkIsTheStandardOne() {
        String l = UpiCheckRules.upiLink("8217740188@upi", "Surya Fish Adda (Test)", new BigDecimal("1"), "token 7");
        assertEquals("upi://pay?pa=8217740188%40upi&pn=Surya%20Fish%20Adda%20%28Test%29&am=1.00&cu=INR&tn=token%207", l);
    }

    // ---------------- SMS texts ----------------
    @Test void smsTextsAreShortAndClear() {
        String ok = PaymentSmsRules.success("Surya Fish Adda", 12, new BigDecimal("6030.00"), "UPI");
        assertEquals("Surya Fish Adda: payment Rs.6030 for token 12 received (UPI). Thank you!", ok);
        String bad = PaymentSmsRules.failure("Surya Fish Adda", 12, new BigDecimal("6030"), "UPI money not received");
        assertTrue(bad.contains("NOT received") && bad.contains("UPI money not received"));
        assertTrue(PaymentSmsRules.bulkBooked("Surya Fish Adda", 3, 50, new BigDecimal("6030")).length() <= 160);
        assertTrue(PaymentSmsRules.testClaimed("8217740188@upi", "4321\n99").contains("ref 4321 99"));
        assertTrue(PaymentSmsRules.testResult("a@upi", true).startsWith("UPI CHECK PASSED"));
    }
}
