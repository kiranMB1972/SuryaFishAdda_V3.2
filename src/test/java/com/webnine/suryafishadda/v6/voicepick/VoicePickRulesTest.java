package com.webnine.suryafishadda.v6.voicepick;

import org.junit.jupiter.api.Test;
import java.time.LocalTime;
import static org.junit.jupiter.api.Assertions.*;

class VoicePickRulesTest {
    static final LocalTime SIX = LocalTime.of(6, 0), TEN_PM = LocalTime.of(22, 0);

    @Test void listensInOpeningHoursButRestsInTheRush() {
        assertTrue(VoicePickRules.listeningNow(LocalTime.of(12, 3), SIX, TEN_PM, true));
        assertFalse(VoicePickRules.listeningNow(LocalTime.of(19, 0), SIX, TEN_PM, true));
        assertTrue(VoicePickRules.listeningNow(LocalTime.of(19, 0), SIX, TEN_PM, false));
        assertFalse(VoicePickRules.listeningNow(LocalTime.of(5, 59), SIX, TEN_PM, false));
        assertFalse(VoicePickRules.listeningNow(TEN_PM, SIX, TEN_PM, false));
    }
    @Test void windowMayCrossMidnight() {
        assertTrue(VoicePickRules.listeningNow(LocalTime.of(23, 30), LocalTime.of(22, 0), LocalTime.of(2, 0), false));
        assertFalse(VoicePickRules.listeningNow(LocalTime.of(3, 0), LocalTime.of(22, 0), LocalTime.of(2, 0), false));
    }
    @Test void badSettingsFallBackSafely() {
        assertEquals(SIX, VoicePickRules.time("six", SIX));
        assertEquals(LocalTime.of(7, 30), VoicePickRules.time(" 07:30 ", SIX));
        assertEquals(3, VoicePickRules.lockSeconds(0));
        assertEquals(30, VoicePickRules.lockSeconds(99));
        assertFalse(VoicePickRules.listeningNow(null, SIX, TEN_PM, true));
    }
}
