package com.webnine.suryafishadda.v42.doorstep;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DoorstepRulesTest {
    @Test void storedFixRoundTrips() {
        var f = new DoorstepRules.Fix("CONFIRMED", 12.154321, 77.109876, 14, 1765900000000L, 35);
        assertEquals(f, DoorstepRules.decode(DoorstepRules.encode(f)));
    }
    @Test void garbageNeverThrows() { assertNull(DoorstepRules.decode(null)); assertNull(DoorstepRules.decode("")); assertNull(DoorstepRules.decode("a|b")); assertNull(DoorstepRules.decode("X|1|2|3|4|five")); }
    @Test void aSmallMoveIsConfirmedALongOneIsCorrected() {
        assertEquals("CONFIRMED", DoorstepRules.stateFor(12.15, 77.11, 12.1501, 77.1101));
        assertEquals("CORRECTED", DoorstepRules.stateFor(12.15, 77.11, 12.155, 77.11));
        assertEquals("CONFIRMED", DoorstepRules.stateFor(null, null, 12.15, 77.11));
    }
    @Test void smsCarriesTheLinkAndFlashSaysWhatHappened() {
        String s = DoorstepRules.requestSms("Surya Fish Adda", 7, "https://x.onrender.com", "k1");
        assertTrue(s.contains("token 7") && s.endsWith("https://x.onrender.com/#/where/k1"));
        assertTrue(DoorstepRules.flash("CORRECTED", 7, 420).contains("420 m"));
        assertTrue(DoorstepRules.flash("CONFIRMED", 7, 0).contains("confirmed"));
    }
    @Test void keyIsShortEnoughForTheSettingsTable() { assertTrue(DoorstepRules.key("0".repeat(36)).length() <= 60); }
}
