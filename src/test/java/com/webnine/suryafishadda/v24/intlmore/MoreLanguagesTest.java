package com.webnine.suryafishadda.v24.intlmore;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/** V2.4 Italian / Portuguese. */
class MoreLanguagesTest {
    /** WHY: every server-side piece a language needs is there for both. */
    @Test void completeForBothLanguages() {
        for (String l : MoreLanguages.CODES) {
            assertFalse(MoreLanguages.WELCOME.get(l).isEmpty(), l);
            assertEquals(3, MoreLanguages.narration(l).length, l);
            assertTrue(MoreLanguages.narration(l)[1].contains("{n}"), l);
            assertTrue(MoreLanguages.SHARE_MESSAGE.get(l).contains("{link}"), l);
            assertEquals(10, MoreLanguages.NUMBER_WORDS.get(l).length, l);
            assertEquals(2, MoreLanguages.showNames(l).length, l);
            assertFalse(MoreLanguages.ACCENTS.get(l).isEmpty(), l);
        }
    }
    /** WHY: every dish of the first menu has an Italian and a Portuguese name; an unknown code falls back (empty) - never null. */
    @Test void dishNames() {
        for (String c : new String[] {"FISH_FRY", "FISH_CURRY", "FISH_BIRYANI", "FISH_MEALS", "PRAWN_FRY", "PRAWN_CURRY", "CRAB_MASALA", "FISH_65", "SEER_TAWA_FRY", "MACKEREL_FRY"}) {
            assertNotNull(MoreLanguages.dishNames(c).get("it"), c); assertNotNull(MoreLanguages.dishNames(c).get("pt"), c);
        }
        assertTrue(MoreLanguages.dishNames("NEW_DISH").isEmpty()); assertTrue(MoreLanguages.dishNames(null).isEmpty());
        assertNull(MoreLanguages.narration("kn")); assertNull(MoreLanguages.narration(null)); assertFalse(MoreLanguages.known("xx"));
    }
}
