package com.webnine.suryafishadda.v6.addressedit;

import org.junit.jupiter.api.Test;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;

class AddressEditRulesTest {
    static final LocalDateTime T0 = LocalDateTime.of(2026, 12, 18, 12, 0);

    @Test void typingGivesTwoMoreMinutes() {
        assertEquals(T0.plusSeconds(150), AddressEditRules.held(T0.plusSeconds(30), T0, T0.plusSeconds(90)));
    }
    @Test void neverShortensALaterDeadline() {
        assertEquals(T0.plusMinutes(10), AddressEditRules.held(T0.plusSeconds(10), T0, T0.plusMinutes(10)));
    }
    @Test void aForgottenScreenStillEndsAfterFifteenMinutes() {
        assertEquals(T0.plusMinutes(15), AddressEditRules.held(T0.plusMinutes(14), T0, T0.plusMinutes(14)));
    }
}
